import { Marketplace } from '../marketplace.mjs';
export function fixture() {
  let time = Date.parse('2030-06-01T00:00:00+05:30'),
    count = 0;
  const m = new Marketplace(':memory:', { now: () => time });
  const account = (role) =>
    m.register(
      {
        name: 'Fixture ' + role,
        email: `fixture${++count}@example.test`,
        phone: '9876543210',
        password: 'fixture-password',
        role,
      },
      role === 'admin',
    );
  const admin = account('admin'),
    customer = account('customer');
  const addArtist = () => {
    const user = account('artist');
    m.saveArtist(user, {
      accepting: true,
      zones: ['naini'],
      config: { days: [0, 1, 2, 3, 4, 5, 6], start: '09:00', end: '19:00' },
    });
    m.saveOffering(user, { serviceId: 'party-makeup', price: 1000, duration: 60 });
    m.admin(admin, 'verify', { kind: 'artist', id: user.id, status: 'Verified' });
    m.admin(admin, 'skill', { artistId: user.id, serviceId: 'party-makeup', approved: true });
    return user;
  };
  const artist = addArtist();
  const address = m.address(customer, { address: 'Private test address street', zoneId: 'naini' }),
    request = {
      addressId: address.id,
      zoneId: 'naini',
      services: ['party-makeup'],
      date: '2030-06-03',
      time: '10:00',
      people: 1,
    };
  const create = () => {
    const quote = m.match(customer, request).candidates[0].quote;
    return m.createBooking(customer, {
      ...request,
      acceptedTotal: quote.total,
      idempotency: 'fixture-booking-' + ++count,
    });
  };
  return {
    m,
    admin,
    customer,
    artist,
    account,
    addArtist,
    request,
    create,
    advance: (milliseconds) => (time += milliseconds),
  };
}
