import React, { useEffect, useState } from 'react';
import { db } from '../firebase';
import { collection, query, where, onSnapshot, doc, updateDoc } from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext';
import DashboardHeader from '../components/DashboardHeader';
import { Ticket, CheckCircle, XCircle, User } from 'lucide-react';
import { toast } from 'sonner';

import { completeTripAndPayCommission } from '../utils/paymentUtils';

export default function ConductorDashboard() {
  const { user, profile } = useAuth();
  const [trips, setTrips] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [profiles, setProfiles] = useState<Record<string, any>>({});
  const [selectedTrip, setSelectedTrip] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;

    // Listen to trips assigned to conductor
    const qTrips = query(collection(db, 'trips'), where('conductorId', '==', user.uid));
    const unsubTrips = onSnapshot(qTrips, (snapshot) => {
      setTrips(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => {
      console.error("Error fetching trips:", error);
    });

    // Fetch all profiles to map passenger IDs to names
    const unsubProfiles = onSnapshot(collection(db, 'profiles'), (snapshot) => {
      const profs: Record<string, any> = {};
      snapshot.docs.forEach(doc => {
        profs[doc.id] = doc.data();
      });
      setProfiles(profs);
    });

    return () => {
      unsubTrips();
      unsubProfiles();
    };
  }, [user]);

  useEffect(() => {
    if (!selectedTrip) {
      setTickets([]);
      return;
    }

    // Listen to tickets for selected trip
    const qTickets = query(collection(db, 'tickets'), where('tripId', '==', selectedTrip));
    const unsubTickets = onSnapshot(qTickets, (snapshot) => {
      setTickets(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => {
      console.error("Error fetching tickets:", error);
    });

    return () => unsubTickets();
  }, [selectedTrip]);

  const verifyTicket = async (ticketId: string, currentStatus: string) => {
    try {
      const newStatus = currentStatus === 'confirmed' ? 'pending' : 'confirmed';
      await updateDoc(doc(db, 'tickets', ticketId), {
        status: newStatus
      });
      toast.success(`Ticket marked as ${newStatus}`);
    } catch (error) {
      console.error("Error verifying ticket:", error);
      toast.error("Failed to verify ticket.");
    }
  };

  const completeTrip = async (tripId: string) => {
    try {
      const success = await completeTripAndPayCommission(tripId);
      if (success) {
        toast.success("Trip completed and commission paid");
      }
    } catch (error) {
      console.error("Error completing trip:", error);
      toast.error("Failed to complete trip.");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <DashboardHeader title="Conductor Dashboard" />
      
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
              trips.map(trip => (
                <button
                  key={trip.id}
                  onClick={() => setSelectedTrip(trip.id)}
                  className={`text-left bg-white rounded-xl shadow-sm border p-6 transition-all ${
                    selectedTrip === trip.id ? 'border-blue-600 ring-2 ring-blue-100' : 'border-gray-200 hover:border-blue-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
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
                  <p className="text-sm text-gray-500 mb-4">{new Date(trip.departureTime).toLocaleString()}</p>
                  <p className="text-sm font-medium text-blue-600">View Tickets &rarr;</p>
                </button>
              ))
            )}
          </div>
        </div>

        {selectedTrip && (
          <div>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold text-gray-900">Tickets for Trip</h2>
              {trips.find(t => t.id === selectedTrip)?.status === 'in-progress' && (
                <button
                  onClick={() => completeTrip(selectedTrip)}
                  className="bg-green-600 hover:bg-green-700 text-white font-medium py-2 px-4 rounded-lg transition-colors flex items-center gap-2"
                >
                  <CheckCircle size={16} /> Complete Trip
                </button>
              )}
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left text-gray-500">
                  <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                    <tr>
                      <th className="px-6 py-3">Ticket ID</th>
                      <th className="px-6 py-3">Passenger</th>
                      <th className="px-6 py-3">Seat</th>
                      <th className="px-6 py-3">Status</th>
                      <th className="px-6 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tickets.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-6 py-12 text-center text-gray-500">No tickets booked for this trip yet.</td>
                      </tr>
                    ) : (
                      tickets.map(ticket => {
                        const passengerName = profiles[ticket.passengerId]?.fullName || 'Unknown Passenger';
                        return (
                          <tr key={ticket.id} className="bg-white border-b hover:bg-gray-50">
                            <td className="px-6 py-4 font-medium text-gray-900">#{ticket.id.slice(0, 8)}</td>
                            <td className="px-6 py-4 flex items-center gap-2">
                              <User size={16} className="text-gray-400" />
                              {passengerName}
                            </td>
                            <td className="px-6 py-4">{ticket.seatNumber}</td>
                            <td className="px-6 py-4">
                              <span className={`flex items-center gap-1 w-fit px-2.5 py-0.5 rounded text-xs font-medium ${
                                ticket.status === 'confirmed' ? 'bg-green-100 text-green-800' :
                                ticket.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                                'bg-red-100 text-red-800'
                              }`}>
                                {ticket.status === 'confirmed' ? <CheckCircle size={14} /> : <XCircle size={14} />}
                                {ticket.status}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-right">
                              <button
                                onClick={() => verifyTicket(ticket.id, ticket.status)}
                                className={`text-sm font-medium px-3 py-1.5 rounded-lg transition-colors ${
                                  ticket.status === 'confirmed' 
                                    ? 'text-red-600 hover:bg-red-50' 
                                    : 'text-green-600 hover:bg-green-50'
                                }`}
                              >
                                {ticket.status === 'confirmed' ? 'Revoke' : 'Verify'}
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
