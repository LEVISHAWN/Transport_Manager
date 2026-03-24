import React, { useEffect, useState } from 'react';
import { db } from '../firebase';
import { collection, query, where, onSnapshot, doc, updateDoc } from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext';
import DashboardHeader from '../components/DashboardHeader';
import { Bus, Clock, MapPin, Play, CheckCircle, XCircle } from 'lucide-react';
import { toast } from 'sonner';

import { completeTripAndPayCommission } from '../utils/paymentUtils';

export default function DriverDashboard() {
  const { user, profile } = useAuth();
  const [trips, setTrips] = useState<any[]>([]);
  const [vehicles, setVehicles] = useState<Record<string, any>>({});

  useEffect(() => {
    if (!user) return;

    // Listen to trips assigned to driver
    const qTrips = query(collection(db, 'trips'), where('driverId', '==', user.uid));
    const unsubTrips = onSnapshot(qTrips, (snapshot) => {
      setTrips(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => {
      console.error("Error fetching trips:", error);
    });

    // Fetch vehicles to show registration numbers
    const unsubVehicles = onSnapshot(collection(db, 'vehicles'), (snapshot) => {
      const vehs: Record<string, any> = {};
      snapshot.docs.forEach(doc => {
        vehs[doc.id] = doc.data();
      });
      setVehicles(vehs);
    });

    return () => {
      unsubTrips();
      unsubVehicles();
    };
  }, [user]);

  const updateTripStatus = async (tripId: string, newStatus: string) => {
    try {
      if (newStatus === 'completed') {
        const success = await completeTripAndPayCommission(tripId);
        if (success) {
          toast.success("Trip completed and commission paid");
        }
      } else {
        await updateDoc(doc(db, 'trips', tripId), {
          status: newStatus
        });
        toast.success(`Trip status updated to ${newStatus}`);
      }
    } catch (error) {
      console.error("Error updating trip status:", error);
      toast.error("Failed to update trip status.");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <DashboardHeader title="Driver Dashboard" />
      
      <main className="max-w-7xl mx-auto p-4 md:p-8">
        <div className="mb-8 bg-white rounded-xl shadow-sm border border-gray-200 p-6 flex justify-between items-center">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Wallet Balance</h2>
            <p className="text-gray-500 text-sm">Your total earnings from commissions</p>
          </div>
          <div className="text-2xl font-bold text-green-600">
            KES {(profile?.walletBalance || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
        </div>

        <div className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Your Assigned Trips</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {trips.length === 0 ? (
              <p className="text-gray-500 col-span-full py-4">No trips assigned to you currently.</p>
            ) : (
              trips.map(trip => {
                const vehicleReg = vehicles[trip.vehicleId]?.registrationNumber || 'Unknown Vehicle';
                return (
                  <div key={trip.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-semibold text-gray-900">{trip.route}</h3>
                      <span className={`text-xs font-medium px-2.5 py-0.5 rounded ${
                        trip.status === 'scheduled' ? 'bg-blue-100 text-blue-800' :
                        trip.status === 'in-progress' ? 'bg-yellow-100 text-yellow-800' :
                        trip.status === 'completed' ? 'bg-green-100 text-green-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {trip.status}
                      </span>
                    </div>
                    <div className="space-y-2 mb-6 text-sm text-gray-600">
                      <div className="flex items-center gap-2">
                        <Clock size={16} />
                        <span>{new Date(trip.departureTime).toLocaleString()}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Bus size={16} />
                        <span>Vehicle: {vehicleReg}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin size={16} />
                        <span>Route: {trip.route}</span>
                      </div>
                    </div>
                    
                    <div className="flex gap-2">
                      {trip.status === 'scheduled' && (
                        <button
                          onClick={() => updateTripStatus(trip.id, 'in-progress')}
                          className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
                        >
                          <Play size={16} /> Start Trip
                        </button>
                      )}
                      {trip.status === 'in-progress' && (
                        <button
                          onClick={() => updateTripStatus(trip.id, 'completed')}
                          className="flex-1 bg-green-600 hover:bg-green-700 text-white font-medium py-2 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
                        >
                          <CheckCircle size={16} /> Complete Trip
                        </button>
                      )}
                      {(trip.status === 'scheduled' || trip.status === 'in-progress') && (
                        <button
                          onClick={() => updateTripStatus(trip.id, 'cancelled')}
                          className="flex-1 bg-red-100 hover:bg-red-200 text-red-700 font-medium py-2 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
                        >
                          <XCircle size={16} /> Cancel
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
