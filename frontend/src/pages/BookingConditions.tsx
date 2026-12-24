import { Link } from 'react-router-dom';
import SEOHead from '../components/common/SEOHead';

const conditions = [
  ['Booking Requests', 'Bookings begin as pending requests. Partners or administrators confirm availability before a reservation becomes final.'],
  ['Payment Status', 'A booking can be unpaid, paid, or refunded. Paid bookings require reconciliation before cancellation or refund decisions are finalized.'],
  ['Capacity And Dates', 'Tours, rooms, restaurants, and activities may reject duplicate, overlapping, past, or over-capacity requests to protect partner operations.'],
  ['Traveler Communication', 'Confirmation, rejection, and operational updates should be communicated through dashboard status changes and booking notifications.'],
] as const;

const BookingConditions = () => (
  <div className="trust-page">
    <SEOHead
      title="Booking Conditions"
      description="FreeWings direct reservation, CMI payment, cancellation, and capacity conditions."
      url="/booking-conditions"
    />
    <section className="trust-hero" data-reveal="fade">
      <div>
        <p className="elite-eyebrow">Traveler Terms</p>
        <h1 className="elite-heading">Booking <span className="text-gradient">Conditions</span></h1>
        <p className="trust-lede">
          A clear operational lifecycle for live availability, direct reservation, CMI payment status, cancellations, and support escalation.
        </p>
      </div>
      <aside className="trust-proof" aria-label="Booking safety commitment">
        <p className="trust-proof-label">Marketplace Standard</p>
        <strong>Confirmed only when capacity is real.</strong>
        <span>Every reservation should preserve an auditable status, price snapshot, and communication path.</span>
      </aside>
    </section>

    <section className="trust-timeline" aria-label="Booking lifecycle">
      {conditions.map(([title, body], index) => (
        <article key={title} className="trust-step">
          <div className="trust-step-number" aria-hidden="true">
            {index + 1}
          </div>
          <div>
            <span>Step 0{index + 1}</span>
            <h2>{title}</h2>
            <p>{body}</p>
          </div>
        </article>
      ))}
    </section>

    <section className="trust-actions" aria-label="Booking actions">
      <Link to="/search" className="btn-primary-premium inline-flex justify-center !rounded-2xl">
        Browse Experiences
      </Link>
      <Link to="/contact" className="btn-secondary-premium inline-flex justify-center !rounded-2xl">
        Ask Concierge
      </Link>
    </section>
  </div>
);

export default BookingConditions;
