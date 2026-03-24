import React, { useEffect, useState } from 'react';
import { db } from '../firebase';
import { collection, query, where, onSnapshot, addDoc, serverTimestamp, doc, updateDoc, getDoc, increment } from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext';
import DashboardHeader from '../components/DashboardHeader';
import { Bus, Ticket, CreditCard, Clock, CheckCircle, XCircle, X } from 'lucide-react';
import { toast } from 'sonner';

import { completeTripAndPayCommission } from '../utils/paymentUtils';

export default function PassengerDashboard() {
  const { user } = useAuth();
  const [trips, setTrips] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'trips' | 'tickets' | 'payments'>('trips');

  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [selectedTrip, setSelectedTrip] = useState<any>(null);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    if (!user) return;

    // Listen to scheduled trips
    const qTrips = query(collection(db, 'trips'), where('status', '==', 'scheduled'));
    const unsubTrips = onSnapshot(qTrips, (snapshot) => {
      setTrips(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => {
      console.error("Error fetching trips:", error);
    });

    // Listen to user's tickets
    const qTickets = query(collection(db, 'tickets'), where('passengerId', '==', user.uid));
    const unsubTickets = onSnapshot(qTickets, (snapshot) => {
      setTickets(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => {
      console.error("Error fetching tickets:", error);
    });

    // Listen to user's payments
    const qPayments = query(collection(db, 'payments'), where('passengerId', '==', user.uid));
    const unsubPayments = onSnapshot(qPayments, (snapshot) => {
      setPayments(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => {
      console.error("Error fetching payments:", error);
    });

    return () => {
      unsubTrips();
      unsubTickets();
      unsubPayments();
    };
  }, [user]);

  const handleBookClick = (trip: any) => {
    setSelectedTrip(trip);
    setIsBookingModalOpen(true);
  };

  const processBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedTrip || !phoneNumber) return;
    
    setIsProcessing(true);
    try {
      // Create a pending ticket
      const ticketRef = await addDoc(collection(db, 'tickets'), {
        tripId: selectedTrip.id,
        passengerId: user.uid,
        seatNumber: Math.floor(Math.random() * 14) + 1, // Random seat for now
        status: 'pending',
        createdAt: serverTimestamp()
      });

      // Simulate M-Pesa Payment Delay
      toast.info("Processing M-Pesa payment...");
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Create Payment Record
      await addDoc(collection(db, 'payments'), {
        ticketId: ticketRef.id,
        passengerId: user.uid,
        amount: selectedTrip.price,
        phoneNumber: phoneNumber,
        transactionId: 'MPESA' + Math.floor(Math.random() * 1000000),
        status: 'completed', // Simulate success
        createdAt: serverTimestamp()
      });

      // Update ticket to confirmed
      await updateDoc(doc(db, 'tickets', ticketRef.id), {
        status: 'confirmed'
      });

      // Update trip bookedSeats
      const tripRef = doc(db, 'trips', selectedTrip.id);
      const tripSnap = await getDoc(tripRef);
      if (tripSnap.exists()) {
        const tripData = tripSnap.data();
        const newBookedSeats = (tripData.bookedSeats || 0) + 1;
        const capacity = tripData.capacity || 14;
        
        const updateData: any = {
          bookedSeats: increment(1)
        };
        
        if (newBookedSeats >= capacity) {
          updateData.status = 'in-progress';
        }
        
        await updateDoc(tripRef, updateData);
      }

      toast.success('Ticket booked and paid successfully!');
      setIsBookingModalOpen(false);
      setPhoneNumber('');
      setActiveTab('tickets');
    } catch (error) {
      console.error("Error booking ticket:", error);
      toast.error('Failed to book ticket.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDestinationReached = async (tripId: string) => {
    setIsProcessing(true);
    try {
      const success = await completeTripAndPayCommission(tripId);
      if (success) {
        toast.success("Destination reached! Trip completed and commission paid.");
      }
    } catch (error) {
      console.error("Error completing trip:", error);
      toast.error("Failed to complete trip.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <DashboardHeader title="Passenger Dashboard" />
      
      <main className="max-w-7xl mx-auto p-4 md:p-8">
        <div className="flex space-x-4 mb-8 border-b border-gray-200">
          <button
            onClick={() => setActiveTab('trips')}
            className={`pb-4 px-2 font-medium transition-colors ${activeTab === 'trips' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
          >
            Available Trips
          </button>
          <button
            onClick={() => setActiveTab('tickets')}
            className={`pb-4 px-2 font-medium transition-colors ${activeTab === 'tickets' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
          >
            My Tickets
          </button>
          <button
            onClick={() => setActiveTab('payments')}
            className={`pb-4 px-2 font-medium transition-colors ${activeTab === 'payments' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
          >
            Payment History
          </button>
        </div>

        {activeTab === 'trips' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {trips.length === 0 ? (
              <p className="text-gray-500 col-span-full text-center py-12">No scheduled trips available.</p>
            ) : (
              trips.map(trip => (
                <div key={trip.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-gray-900">{trip.route}</h3>
                    <span className="bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-0.5 rounded">
                      KES {trip.price}
                    </span>
                  </div>
                  <div className="space-y-2 mb-6 text-sm text-gray-600">
                    <div className="flex items-center gap-2">
                      <Clock size={16} />
                      <span>{new Date(trip.departureTime).toLocaleString()}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Bus size={16} />
                      <span>Vehicle ID: {trip.vehicleId}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleBookClick(trip)}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg transition-colors"
                  >
                    Book Ticket
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'tickets' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {tickets.length === 0 ? (
              <p className="text-gray-500 col-span-full text-center py-12">You haven't booked any tickets yet.</p>
            ) : (
              tickets.map(ticket => {
                const trip = trips.find(t => t.id === ticket.tripId) || { route: 'Unknown Route', departureTime: new Date().toISOString() };
                return (
                  <div key={ticket.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-semibold text-gray-900">Ticket #{ticket.id.slice(0, 6)}</h3>
                      {ticket.status === 'confirmed' ? (
                        <span className="flex items-center gap-1 text-green-600 text-sm font-medium">
                          <CheckCircle size={16} /> Confirmed
                        </span>
                      ) : ticket.status === 'pending' ? (
                        <span className="flex items-center gap-1 text-yellow-600 text-sm font-medium">
                          <Clock size={16} /> Pending
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-red-600 text-sm font-medium">
                          <XCircle size={16} /> Cancelled
                        </span>
                      )}
                    </div>
                    <div className="space-y-2 text-sm text-gray-600">
                      <div className="flex items-center gap-2">
                        <Bus size={16} />
                        <span>Route: {trip.route}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Ticket size={16} />
                        <span>Seat: {ticket.seatNumber}</span>
                      </div>
                    </div>
                    {ticket.status === 'confirmed' && trip.status === 'in-progress' && (
                      <div className="mt-4 pt-4 border-t border-gray-100">
                        <button
                          onClick={() => handleDestinationReached(trip.id)}
                          disabled={isProcessing}
                          className="w-full bg-green-600 hover:bg-green-700 text-white font-medium py-2 px-4 rounded-lg transition-colors disabled:opacity-50"
                        >
                          Destination Reached
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {activeTab === 'payments' && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left text-gray-500">
                <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                  <tr>
                    <th className="px-6 py-3">Transaction ID</th>
                    <th className="px-6 py-3">Amount</th>
                    <th className="px-6 py-3">Phone</th>
                    <th className="px-6 py-3">Date</th>
                    <th className="px-6 py-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center text-gray-500">No payment history found.</td>
                    </tr>
                  ) : (
                    payments.map(payment => (
                      <tr key={payment.id} className="bg-white border-b hover:bg-gray-50">
                        <td className="px-6 py-4 font-medium text-gray-900">{payment.transactionId}</td>
                        <td className="px-6 py-4">KES {payment.amount}</td>
                        <td className="px-6 py-4">{payment.phoneNumber}</td>
                        <td className="px-6 py-4">
                          {payment.createdAt?.toDate ? payment.createdAt.toDate().toLocaleString() : 'Pending...'}
                        </td>
                        <td className="px-6 py-4">
                          <span className={`px-2.5 py-0.5 rounded text-xs font-medium ${
                            payment.status === 'completed' ? 'bg-green-100 text-green-800' :
                            payment.status === 'failed' ? 'bg-red-100 text-red-800' :
                            'bg-yellow-100 text-yellow-800'
                          }`}>
                            {payment.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Booking Modal */}
        {isBookingModalOpen && selectedTrip && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-semibold">Book Ticket</h2>
                <button onClick={() => setIsBookingModalOpen(false)} className="text-gray-500 hover:text-gray-700"><X size={20}/></button>
              </div>
              <div className="mb-6 bg-gray-50 p-4 rounded-lg">
                <p className="font-medium text-gray-900">{selectedTrip.route}</p>
                <p className="text-sm text-gray-500">{new Date(selectedTrip.departureTime).toLocaleString()}</p>
                <p className="text-lg font-bold text-blue-600 mt-2">KES {selectedTrip.price}</p>
              </div>
              <form onSubmit={processBooking} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">M-Pesa Phone Number</label>
                  <input 
                    type="tel" 
                    value={phoneNumber} 
                    onChange={e => setPhoneNumber(e.target.value)} 
                    required 
                    placeholder="e.g. 0712345678" 
                    className="w-full border border-gray-300 rounded-lg p-2" 
                  />
                  <p className="text-xs text-gray-500 mt-1">You will receive an STK push on this number.</p>
                </div>
                <button 
                  type="submit" 
                  disabled={isProcessing}
                  className="w-full bg-blue-600 text-white font-medium py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 flex justify-center items-center gap-2"
                >
                  {isProcessing ? 'Processing...' : `Pay KES ${selectedTrip.price}`}
                </button>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
