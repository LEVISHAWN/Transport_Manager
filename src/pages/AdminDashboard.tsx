import React, { useEffect, useState } from 'react';
import { db } from '../firebase';
import { collection, query, onSnapshot, doc, updateDoc, addDoc, serverTimestamp, deleteDoc, setDoc } from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext';
import DashboardHeader from '../components/DashboardHeader';
import { Users, Bus, Map, Building, Plus, X, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import { completeTripAndPayCommission } from '../utils/paymentUtils';

export default function AdminDashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'users' | 'saccos' | 'vehicles' | 'trips'>('users');
  
  const [users, setUsers] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [saccos, setSaccos] = useState<any[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [trips, setTrips] = useState<any[]>([]);

  // Modal States
  const [isSaccoModalOpen, setIsSaccoModalOpen] = useState(false);
  const [isVehicleModalOpen, setIsVehicleModalOpen] = useState(false);
  const [isTripModalOpen, setIsTripModalOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState<string | null>(null);

  // Form States
  const [saccoName, setSaccoName] = useState('');
  const [saccoDesc, setSaccoDesc] = useState('');
  
  const [vehicleSaccoId, setVehicleSaccoId] = useState('');
  const [vehicleReg, setVehicleReg] = useState('');
  const [vehicleCap, setVehicleCap] = useState('');

  const [tripVehicleId, setTripVehicleId] = useState('');
  const [tripSaccoId, setTripSaccoId] = useState('');
  const [tripRoute, setTripRoute] = useState('');
  const [tripPrice, setTripPrice] = useState('');
  const [tripDate, setTripDate] = useState('');

  useEffect(() => {
    if (!user) return;

    const unsubUsers = onSnapshot(collection(db, 'profiles'), (snapshot) => {
      setUsers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    
    const unsubRoles = onSnapshot(collection(db, 'user_roles'), (snapshot) => {
      setRoles(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    const unsubSaccos = onSnapshot(collection(db, 'saccos'), (snapshot) => {
      setSaccos(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    const unsubVehicles = onSnapshot(collection(db, 'vehicles'), (snapshot) => {
      setVehicles(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    const unsubTrips = onSnapshot(collection(db, 'trips'), (snapshot) => {
      setTrips(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    return () => {
      unsubUsers();
      unsubRoles();
      unsubSaccos();
      unsubVehicles();
      unsubTrips();
    };
  }, [user]);

  const updateUserRole = async (userId: string, newRole: string) => {
    try {
      if (userId === user?.uid) {
        toast.error("You cannot change your own role.");
        return;
      }
      await setDoc(doc(db, 'user_roles', userId), { role: newRole, uid: userId, updatedAt: serverTimestamp() }, { merge: true });
      toast.success("Role updated successfully");
    } catch (error) {
      console.error("Error updating role:", error);
      toast.error("Failed to update role.");
    }
  };

  const handleDeleteUser = async (userId: string) => {
    try {
      await deleteDoc(doc(db, 'profiles', userId));
      await deleteDoc(doc(db, 'user_roles', userId));
      toast.success("User removed successfully");
    } catch (error) {
      console.error("Error deleting user:", error);
      toast.error("Failed to remove user.");
    } finally {
      setUserToDelete(null);
    }
  };

  const handleAddSacco = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!saccoName) return;
    try {
      await addDoc(collection(db, 'saccos'), {
        name: saccoName,
        description: saccoDesc,
        createdAt: serverTimestamp()
      });
      toast.success("SACCO added successfully");
      setIsSaccoModalOpen(false);
      setSaccoName('');
      setSaccoDesc('');
    } catch (error) {
      console.error("Error adding SACCO:", error);
      toast.error("Failed to add SACCO");
    }
  };

  const handleAddVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vehicleSaccoId || !vehicleReg || !vehicleCap) return;
    try {
      await addDoc(collection(db, 'vehicles'), {
        saccoId: vehicleSaccoId,
        registrationNumber: vehicleReg,
        capacity: parseInt(vehicleCap, 10),
        createdAt: serverTimestamp()
      });
      toast.success("Vehicle added successfully");
      setIsVehicleModalOpen(false);
      setVehicleSaccoId('');
      setVehicleReg('');
      setVehicleCap('');
    } catch (error) {
      console.error("Error adding vehicle:", error);
      toast.error("Failed to add vehicle");
    }
  };

  const handleAddTrip = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tripVehicleId || !tripSaccoId || !tripRoute || !tripPrice || !tripDate) return;
    try {
      const selectedVehicle = vehicles.find(v => v.id === tripVehicleId);
      const capacity = selectedVehicle ? selectedVehicle.capacity : 14;

      await addDoc(collection(db, 'trips'), {
        vehicleId: tripVehicleId,
        saccoId: tripSaccoId,
        driverId: 'unassigned',
        conductorId: 'unassigned',
        route: tripRoute,
        departureTime: new Date(tripDate).toISOString(),
        price: parseFloat(tripPrice),
        status: 'scheduled',
        capacity: capacity,
        bookedSeats: 0,
        createdAt: serverTimestamp()
      });
      toast.success("Trip scheduled successfully");
      setIsTripModalOpen(false);
      setTripVehicleId('');
      setTripSaccoId('');
      setTripRoute('');
      setTripPrice('');
      setTripDate('');
    } catch (error) {
      console.error("Error adding trip:", error);
      toast.error("Failed to schedule trip");
    }
  };

  const updateTripStatus = async (tripId: string, status: string) => {
    try {
      if (status === 'completed') {
        const success = await completeTripAndPayCommission(tripId);
        if (success) {
          toast.success("Trip completed and commission paid");
        }
      } else {
        await updateDoc(doc(db, 'trips', tripId), { status });
        toast.success("Trip status updated");
      }
    } catch (error) {
      console.error("Error updating trip status:", error);
      toast.error("Failed to update trip status");
    }
  };

  const assignStaffToTrip = async (tripId: string, field: 'driverId' | 'conductorId', userId: string) => {
    try {
      await updateDoc(doc(db, 'trips', tripId), { [field]: userId });
      toast.success(`Assigned successfully`);
    } catch (error) {
      console.error("Error assigning staff:", error);
      toast.error("Failed to assign staff");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <DashboardHeader title="Admin Dashboard" />
      
      <main className="max-w-7xl mx-auto p-4 md:p-8">
        <div className="flex space-x-4 mb-8 border-b border-gray-200 overflow-x-auto">
          <button
            onClick={() => setActiveTab('users')}
            className={`pb-4 px-2 font-medium transition-colors whitespace-nowrap flex items-center gap-2 ${activeTab === 'users' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
          >
            <Users size={18} /> Users & Roles
          </button>
          <button
            onClick={() => setActiveTab('saccos')}
            className={`pb-4 px-2 font-medium transition-colors whitespace-nowrap flex items-center gap-2 ${activeTab === 'saccos' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
          >
            <Building size={18} /> SACCOs
          </button>
          <button
            onClick={() => setActiveTab('vehicles')}
            className={`pb-4 px-2 font-medium transition-colors whitespace-nowrap flex items-center gap-2 ${activeTab === 'vehicles' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
          >
            <Bus size={18} /> Vehicles
          </button>
          <button
            onClick={() => setActiveTab('trips')}
            className={`pb-4 px-2 font-medium transition-colors whitespace-nowrap flex items-center gap-2 ${activeTab === 'trips' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
          >
            <Map size={18} /> Trips
          </button>
        </div>

        {activeTab === 'users' && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left text-gray-500">
                <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                  <tr>
                    <th className="px-6 py-3">Name</th>
                    <th className="px-6 py-3">User ID</th>
                    <th className="px-6 py-3">Current Role</th>
                    <th className="px-6 py-3">Wallet Balance</th>
                    <th className="px-6 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map(u => {
                    const userRole = roles.find(r => r.id === u.id)?.role || 'passenger';
                    return (
                      <tr key={u.id} className="bg-white border-b hover:bg-gray-50">
                        <td className="px-6 py-4 font-medium text-gray-900">{u.fullName}</td>
                        <td className="px-6 py-4">{u.id}</td>
                        <td className="px-6 py-4">
                          <span className={`px-2.5 py-0.5 rounded text-xs font-medium ${
                            userRole === 'admin' ? 'bg-purple-100 text-purple-800' :
                            userRole === 'driver' ? 'bg-orange-100 text-orange-800' :
                            userRole === 'conductor' ? 'bg-green-100 text-green-800' :
                            'bg-blue-100 text-blue-800'
                          }`}>
                            {userRole}
                          </span>
                        </td>
                        <td className="px-6 py-4 font-medium text-green-600">
                          KES {(u.walletBalance || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <select
                              value={userRole}
                              onChange={(e) => updateUserRole(u.id, e.target.value)}
                              disabled={u.id === user?.uid}
                              className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5"
                            >
                              <option value="passenger">Passenger</option>
                              <option value="conductor">Conductor</option>
                              <option value="driver">Driver</option>
                              <option value="admin">Admin</option>
                            </select>
                            <button
                              onClick={() => {
                                if (u.id === user?.uid) {
                                  toast.error("You cannot remove your own account.");
                                  return;
                                }
                                setUserToDelete(u.id);
                              }}
                              disabled={u.id === user?.uid}
                              className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                              title="Remove User"
                            >
                              <Trash2 size={18} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'saccos' && (
          <div>
            <div className="flex justify-end mb-4">
              <button onClick={() => setIsSaccoModalOpen(true)} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg transition-colors">
                <Plus size={18} /> Add SACCO
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {saccos.map(sacco => (
                <div key={sacco.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">{sacco.name}</h3>
                  <p className="text-sm text-gray-500 mb-4">{sacco.description}</p>
                  <p className="text-xs text-gray-400">ID: {sacco.id}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'vehicles' && (
          <div>
            <div className="flex justify-end mb-4">
              <button onClick={() => setIsVehicleModalOpen(true)} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg transition-colors">
                <Plus size={18} /> Add Vehicle
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {vehicles.map(vehicle => {
                const sacco = saccos.find(s => s.id === vehicle.saccoId);
                return (
                  <div key={vehicle.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">{vehicle.registrationNumber}</h3>
                    <p className="text-sm text-gray-500">Capacity: {vehicle.capacity} seats</p>
                    <p className="text-sm text-gray-500">SACCO: {sacco ? sacco.name : vehicle.saccoId}</p>
                    <p className="text-xs text-gray-400 mt-4">ID: {vehicle.id}</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'trips' && (
          <div>
            <div className="flex justify-end mb-4">
              <button onClick={() => setIsTripModalOpen(true)} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg transition-colors">
                <Plus size={18} /> Schedule Trip
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {trips.map(trip => {
                const vehicle = vehicles.find(v => v.id === trip.vehicleId);
                const sacco = saccos.find(s => s.id === trip.saccoId);
                const drivers = users.filter(u => roles.find(r => r.id === u.id)?.role === 'driver');
                const conductors = users.filter(u => roles.find(r => r.id === u.id)?.role === 'conductor');

                return (
                  <div key={trip.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-lg font-semibold text-gray-900">{trip.route}</h3>
                      <select
                        value={trip.status}
                        onChange={(e) => updateTripStatus(trip.id, e.target.value)}
                        className={`text-xs font-medium px-2 py-1 rounded border-none outline-none ${
                          trip.status === 'scheduled' ? 'bg-blue-100 text-blue-800' :
                          trip.status === 'in-progress' ? 'bg-yellow-100 text-yellow-800' :
                          trip.status === 'completed' ? 'bg-green-100 text-green-800' :
                          'bg-red-100 text-red-800'
                        }`}
                      >
                        <option value="scheduled">Scheduled</option>
                        <option value="in-progress">In Progress</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </div>
                    <div className="space-y-1 mb-4">
                      <p className="text-sm text-gray-600">Price: KES {trip.price}</p>
                      <p className="text-sm text-gray-600">Time: {new Date(trip.departureTime).toLocaleString()}</p>
                      <p className="text-sm text-gray-600">Vehicle: {vehicle ? vehicle.registrationNumber : 'Unknown'}</p>
                      <p className="text-sm text-gray-600">SACCO: {sacco ? sacco.name : 'Unknown'}</p>
                    </div>
                    
                    <div className="space-y-2 mt-4 pt-4 border-t border-gray-100">
                      <div>
                        <label className="block text-xs font-medium text-gray-500 mb-1">Assign Driver</label>
                        <select
                          value={trip.driverId}
                          onChange={(e) => assignStaffToTrip(trip.id, 'driverId', e.target.value)}
                          className="w-full text-sm bg-gray-50 border border-gray-200 rounded p-1.5"
                        >
                          <option value="unassigned">Unassigned</option>
                          {drivers.map(d => (
                            <option key={d.id} value={d.id}>{d.fullName}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-500 mb-1">Assign Conductor</label>
                        <select
                          value={trip.conductorId}
                          onChange={(e) => assignStaffToTrip(trip.id, 'conductorId', e.target.value)}
                          className="w-full text-sm bg-gray-50 border border-gray-200 rounded p-1.5"
                        >
                          <option value="unassigned">Unassigned</option>
                          {conductors.map(c => (
                            <option key={c.id} value={c.id}>{c.fullName}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Modals */}
        {userToDelete && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
              <h2 className="text-xl font-semibold mb-4 text-gray-900">Remove User</h2>
              <p className="text-gray-600 mb-6">Are you sure you want to remove this user? This action cannot be undone.</p>
              <div className="flex justify-end gap-3">
                <button 
                  onClick={() => setUserToDelete(null)} 
                  className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button 
                  onClick={() => handleDeleteUser(userToDelete)} 
                  className="px-4 py-2 bg-red-600 text-white hover:bg-red-700 rounded-lg transition-colors"
                >
                  Remove
                </button>
              </div>
            </div>
          </div>
        )}

        {isSaccoModalOpen && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-semibold">Add SACCO</h2>
                <button onClick={() => setIsSaccoModalOpen(false)} className="text-gray-500 hover:text-gray-700"><X size={20}/></button>
              </div>
              <form onSubmit={handleAddSacco} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                  <input type="text" value={saccoName} onChange={e => setSaccoName(e.target.value)} required className="w-full border border-gray-300 rounded-lg p-2" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                  <textarea value={saccoDesc} onChange={e => setSaccoDesc(e.target.value)} className="w-full border border-gray-300 rounded-lg p-2" rows={3} />
                </div>
                <button type="submit" className="w-full bg-blue-600 text-white font-medium py-2 rounded-lg hover:bg-blue-700">Save SACCO</button>
              </form>
            </div>
          </div>
        )}

        {isVehicleModalOpen && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-semibold">Add Vehicle</h2>
                <button onClick={() => setIsVehicleModalOpen(false)} className="text-gray-500 hover:text-gray-700"><X size={20}/></button>
              </div>
              <form onSubmit={handleAddVehicle} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">SACCO</label>
                  <select value={vehicleSaccoId} onChange={e => setVehicleSaccoId(e.target.value)} required className="w-full border border-gray-300 rounded-lg p-2">
                    <option value="">Select SACCO</option>
                    {saccos.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Registration Number</label>
                  <input type="text" value={vehicleReg} onChange={e => setVehicleReg(e.target.value)} required placeholder="e.g. KAA 123A" className="w-full border border-gray-300 rounded-lg p-2" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Capacity (Seats)</label>
                  <input type="number" value={vehicleCap} onChange={e => setVehicleCap(e.target.value)} required min="1" className="w-full border border-gray-300 rounded-lg p-2" />
                </div>
                <button type="submit" className="w-full bg-blue-600 text-white font-medium py-2 rounded-lg hover:bg-blue-700">Save Vehicle</button>
              </form>
            </div>
          </div>
        )}

        {isTripModalOpen && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-semibold">Schedule Trip</h2>
                <button onClick={() => setIsTripModalOpen(false)} className="text-gray-500 hover:text-gray-700"><X size={20}/></button>
              </div>
              <form onSubmit={handleAddTrip} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">SACCO</label>
                  <select value={tripSaccoId} onChange={e => setTripSaccoId(e.target.value)} required className="w-full border border-gray-300 rounded-lg p-2">
                    <option value="">Select SACCO</option>
                    {saccos.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Vehicle</label>
                  <select value={tripVehicleId} onChange={e => setTripVehicleId(e.target.value)} required className="w-full border border-gray-300 rounded-lg p-2">
                    <option value="">Select Vehicle</option>
                    {vehicles.filter(v => !tripSaccoId || v.saccoId === tripSaccoId).map(v => <option key={v.id} value={v.id}>{v.registrationNumber}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Route</label>
                  <input type="text" value={tripRoute} onChange={e => setTripRoute(e.target.value)} required placeholder="e.g. Nairobi - Mombasa" className="w-full border border-gray-300 rounded-lg p-2" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Departure Time</label>
                  <input type="datetime-local" value={tripDate} onChange={e => setTripDate(e.target.value)} required className="w-full border border-gray-300 rounded-lg p-2" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Price (KES)</label>
                  <input type="number" value={tripPrice} onChange={e => setTripPrice(e.target.value)} required min="0" className="w-full border border-gray-300 rounded-lg p-2" />
                </div>
                <button type="submit" className="w-full bg-blue-600 text-white font-medium py-2 rounded-lg hover:bg-blue-700">Schedule Trip</button>
              </form>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}
