import { doc, getDoc, updateDoc, increment } from 'firebase/firestore';
import { db } from '../firebase';
import { toast } from 'sonner';

export const completeTripAndPayCommission = async (tripId: string) => {
  try {
    const tripRef = doc(db, 'trips', tripId);
    const tripSnap = await getDoc(tripRef);
    
    if (!tripSnap.exists()) return false;

    const tripData = tripSnap.data();
    if (tripData.status === 'completed') {
      toast.info('Trip is already completed.');
      return false;
    }

    // Update trip status
    await updateDoc(tripRef, { status: 'completed' });

    // Calculate commission (10% of total revenue)
    const price = tripData.price || 0;
    const bookedSeats = tripData.bookedSeats || 0;
    const totalRevenue = price * bookedSeats;
    const commission = totalRevenue * 0.10;

    // Pay driver
    if (tripData.driverId && tripData.driverId !== 'unassigned') {
      const driverRef = doc(db, 'profiles', tripData.driverId);
      await updateDoc(driverRef, { walletBalance: increment(commission) });
    }

    // Pay conductor
    if (tripData.conductorId && tripData.conductorId !== 'unassigned') {
      const conductorRef = doc(db, 'profiles', tripData.conductorId);
      await updateDoc(conductorRef, { walletBalance: increment(commission) });
    }

    return true;
  } catch (error) {
    console.error("Error completing trip and paying commission:", error);
    return false;
  }
};
