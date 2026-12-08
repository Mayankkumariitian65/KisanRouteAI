import { ChevronDown } from "lucide-react";
import ScrollReveal from "../animations/ScrollReveal";

const FAQS = [
  {
    q: "How does transport booking work for farmers?",
    a: "After signing in as a farmer, select your destination mandi, crop type, quantity in kg, pickup address, and preferred date. You can attach an open delivery slot and an available local vehicle before submitting.",
  },
  {
    q: "What is Bulk Transport Matching?",
    a: "When your harvest load is smaller than a full truck, you can start or join a district-level Bulk Group heading to the same mandi. Once pooled weight nears target capacity, an available vehicle can be matched to share freight costs.",
  },
  {
    q: "How are Mandi Queue tokens allocated?",
    a: "Each mandi generates sequential daily queue tokens (with priority support for slot-verified and perishable loads). As mandi admins call tokens to unloading gates, waiting positions and estimated wait times recalculate automatically.",
  },
  {
    q: "How does vehicle tracking work?",
    a: "Assigned drivers log trip status milestones (en route, loaded, in transit, arrived at mandi, completed) and coordinates through the Driver Console, updating the farmer's Track Vehicle view.",
  },
  {
    q: "Who can register on KisanRoute AI?",
    a: "Farmers, fleet transporters, and drivers can register directly using a 10-digit mobile number and password. Mandi administrator access is restricted to authorized admin accounts.",
  },
  {
    q: "Can I test the platform without setting up MongoDB Atlas first?",
    a: "Yes. The Login page includes a Quick Role Demo Login panel for Farmer, Transporter, Driver, and Admin roles backed by browser localStorage so you can test every workflow immediately.",
  },
];

export function FAQSection() {
  return (
    <section id="faq" className="section" aria-labelledby="faq-heading">
      <div className="container" style={{ maxWidth: "880px" }}>
        <ScrollReveal>
          <div style={{ textAlign: "center", marginBottom: "2.25rem" }}>
            <span className="kr-section-eyebrow">Frequently Asked Questions</span>
            <h2 id="faq-heading">Common Questions About KisanRoute AI</h2>
            <p style={{ marginBottom: 0 }}>
              Clear answers on bookings, bulk pooling, digital queue tokens, and registration.
            </p>
          </div>
        </ScrollReveal>

        <div className="kr-faq-list">
          {FAQS.map((item) => (
            <details key={item.q} className="kr-faq-item">
              <summary>
                <span>{item.q}</span>
                <ChevronDown size={18} color="var(--color-primary)" aria-hidden="true" />
              </summary>
              <div className="kr-faq-body">{item.a}</div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export default FAQSection;
