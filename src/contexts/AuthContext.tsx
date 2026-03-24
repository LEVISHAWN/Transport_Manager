import React, { createContext, useContext, useEffect, useState } from 'react';
import { auth, db } from '../firebase';
import { 
  onAuthStateChanged, 
  User, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile
} from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { toast } from 'sonner';

interface UserProfile {
  uid: string;
  fullName: string;
  phoneNumber: string;
  walletBalance?: number;
  createdAt: any;
}

interface UserRole {
  uid: string;
  role: 'passenger' | 'conductor' | 'driver' | 'admin';
  createdAt: any;
}

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  role: UserRole | null;
  loading: boolean;
  signInWithGoogle: (intendedRole?: string, adminCode?: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string, fullName: string, intendedRole?: string, adminCode?: string) => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [loading, setLoading] = useState(true);

  const syncUserToMySQL = async (uid: string, email: string, fullName: string, role: string) => {
    try {
      const response = await fetch('/api/users/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uid, email, fullName, role }),
      });
      if (!response.ok) {
        console.warn('Failed to sync user to SQLite.');
      }
    } catch (error) {
      console.warn('Network error syncing user to SQLite:', error);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        try {
          // Check if profile exists
          const profileRef = doc(db, 'profiles', currentUser.uid);
          const profileSnap = await getDoc(profileRef);
          
          let currentProfile;
          if (!profileSnap.exists()) {
            // Create profile
            const newProfile = {
              uid: currentUser.uid,
              fullName: currentUser.displayName || 'New User',
              phoneNumber: '',
              createdAt: serverTimestamp(),
            };
            await setDoc(profileRef, newProfile);
            currentProfile = newProfile as UserProfile;
            setProfile(currentProfile);
          } else {
            currentProfile = profileSnap.data() as UserProfile;
            setProfile(currentProfile);
          }

          // Check if role exists
          const roleRef = doc(db, 'user_roles', currentUser.uid);
          const roleSnap = await getDoc(roleRef);
          
          const intendedRole = sessionStorage.getItem('intendedRole');
          const adminCode = sessionStorage.getItem('adminCode');
          
          let currentRole;
          if (!roleSnap.exists()) {
            // Determine role based on sign-up intent or admin code
            let finalRole = 'passenger';
            if (adminCode === 'SECURE_ADMIN_2026' || currentUser.email === 'levimugendi8@gmail.com') {
              finalRole = 'admin';
            } else if (intendedRole && ['passenger', 'driver', 'conductor'].includes(intendedRole)) {
              finalRole = intendedRole;
            }
            
            const newRole = {
              uid: currentUser.uid,
              role: finalRole,
              createdAt: serverTimestamp(),
            };
            await setDoc(roleRef, newRole);
            currentRole = newRole as UserRole;
            setRole(currentRole);
          } else {
            // If user exists but provided valid admin code, upgrade them
            if (adminCode === 'SECURE_ADMIN_2026') {
              await setDoc(roleRef, { role: 'admin', updatedAt: serverTimestamp() }, { merge: true });
              currentRole = { ...roleSnap.data(), role: 'admin' } as UserRole;
              setRole(currentRole);
            } else {
              currentRole = roleSnap.data() as UserRole;
              setRole(currentRole);
            }
          }
          
          // Sync to MySQL
          if (currentUser.email) {
            await syncUserToMySQL(currentUser.uid, currentUser.email, currentProfile.fullName, currentRole.role);
          }

          // Clear session storage
          sessionStorage.removeItem('intendedRole');
          sessionStorage.removeItem('adminCode');
        } catch (error) {
          console.error("Error fetching user data:", error);
        }
      } else {
        setProfile(null);
        setRole(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const signInWithGoogle = async (intendedRole?: string, adminCode?: string) => {
    if (intendedRole) sessionStorage.setItem('intendedRole', intendedRole);
    if (adminCode) sessionStorage.setItem('adminCode', adminCode);
    
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
  };

  const signUpWithEmail = async (email: string, password: string, fullName: string, intendedRole?: string, adminCode?: string) => {
    if (intendedRole) sessionStorage.setItem('intendedRole', intendedRole);
    if (adminCode) sessionStorage.setItem('adminCode', adminCode);
    
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(userCredential.user, { displayName: fullName });
  };

  const signInWithEmail = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password);
  };

  const logout = async () => {
    await signOut(auth);
  };

  return (
    <AuthContext.Provider value={{ user, profile, role, loading, signInWithGoogle, signUpWithEmail, signInWithEmail, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
