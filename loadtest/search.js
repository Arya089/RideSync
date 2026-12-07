import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE = __ENV.BASE_URL || 'http://host.docker.internal:8080';
const JSON_HEADERS = { 'Content-Type': 'application/json' };

function loginOrRegister(email, role) {
  const body = JSON.stringify({ email: email, password: 'Password123', fullName: 'Load ' + role, phone: '9000000000', role: role });
  let res = http.post(BASE + '/api/auth/register', body, { headers: JSON_HEADERS });
  if (res.status !== 201) {
    res = http.post(BASE + '/api/auth/login', JSON.stringify({ email: email, password: 'Password123' }), { headers: JSON_HEADERS });
  }
  return res.json('token');
}

export const options = {
  stages: [
    { duration: '20s', target: 20 },
    { duration: '40s', target: 50 },
    { duration: '10s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<1000'],
  },
};

export function setup() {
  const driver = loginOrRegister('k6driver@test.com', 'DRIVER');
  const passenger = loginOrRegister('k6passenger@test.com', 'PASSENGER');
  const day = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
  const ride = http.post(BASE + '/api/rides/post', JSON.stringify({
    originName: 'Bangalore', originLat: 12.9716, originLng: 77.5946,
    destinationName: 'Mysore', destLat: 12.2958, destLng: 76.6394,
    departureTime: day + 'T08:00:00', totalSeats: 3, pricePerSeat: 200 }),
    { headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + driver } });
  return { token: passenger, day: day, rideId: ride.json('id') };
}

export default function (data) {
  const headers = { Authorization: 'Bearer ' + data.token };
  const search = http.get(BASE + '/api/rides/search?originLat=12.9767&originLng=77.5713&destLat=12.3052&destLng=76.6553&date=' + data.day + '&seats=1&radiusKm=10', { headers: headers });
  check(search, { 'search 200': (r) => r.status === 200 });
  const one = http.get(BASE + '/api/rides/' + data.rideId, { headers: headers });
  check(one, { 'ride 200': (r) => r.status === 200 });
  sleep(0.2);
}
