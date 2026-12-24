import { Link } from 'react-router-dom';
import SEOHead from '../components/common/SEOHead';

const sections = [
  ['Data We Collect', 'Operational', 'FreeWings collects account details, booking information, reviews, support messages, and saved collection activity needed to operate the travel marketplace.'],
  ['How We Use Data', 'Personalized', 'We use traveler and partner data to authenticate users, manage bookings, personalize discovery, moderate content, improve support, and protect the platform from abuse.'],
  ['Your Controls', 'Portable', 'Travelers can update profile details, remove saved items, manage reviews, and request account or data support through the concierge contact channel.'],
  ['Vendor And Payment Boundaries', 'Tokenized', 'FreeWings does not store full card numbers. Payment and identity verification integrations should use tokenized third-party providers in production.'],
] as const;

const PrivacyPolicy = () => (
  <div className="trust-page">
    <SEOHead
      title="Privacy Policy"
      description="How FreeWings handles traveler, partner, booking, and support data."
      url="/privacy-policy"
    />
    <section className="trust-hero" data-reveal="fade">
      <div>
        <p className="elite-eyebrow">Trust Center</p>
        <h1 className="elite-heading">Privacy <span className="text-gradient">Policy</span></h1>
        <p className="trust-lede">
          A production-minded privacy overview for travelers, partners, bookings, support, and CMI-era payment reconciliation.
        </p>
      </div>
      <aside className="trust-proof" aria-label="Privacy commitments">
        <p className="trust-proof-label">Data Promise</p>
        <strong>No full card numbers stored.</strong>
        <span>Identity, booking, and support records stay tied to clear marketplace operations.</span>
      </aside>
    </section>

    <section className="trust-grid" aria-label="Privacy policy sections">
      {sections.map(([title, tag, body]) => (
        <article key={title} className="trust-card">
          <span>{tag}</span>
          <h2>{title}</h2>
          <p>{body}</p>
        </article>
      ))}
    </section>

    <section className="trust-banner">
      <div>
        <p className="trust-proof-label">Traveler Controls</p>
        <h2>Need a data request?</h2>
        <p>
          Contact the concierge team for access, correction, deletion, or portability requests.
        </p>
      </div>
      <div className="trust-metrics" aria-label="Supported request types">
        <span>Access</span>
        <span>Correction</span>
        <span>Deletion</span>
        <span>Portability</span>
      </div>
      <Link to="/contact" className="btn-primary-premium inline-flex !rounded-2xl">
        Contact Concierge
      </Link>
    </section>
  </div>
);

export default PrivacyPolicy;
