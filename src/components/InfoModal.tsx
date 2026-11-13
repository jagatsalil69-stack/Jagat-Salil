import { X } from 'lucide-react';
import { InfoPageTopic } from '../types/store';

interface InfoModalProps {
  topic: InfoPageTopic;
  onClose: () => void;
}

const TOPIC_CONTENT: Record<
  Exclude<InfoPageTopic, null>,
  { title: string; subtitle: string; body: string[] }
> = {
  about: {
    title: 'About New Way India',
    subtitle: 'Architectural Essentials · Mumbai · New Delhi · Bengaluru',
    body: [
      'Founded on the conviction that daily dress should balance tactile luxury with architectural restraint, New Way creates cohesive wardrobes for women and men across India.',
      'Every coat, dress, knit, and tailored trouser is developed in small seasonal editions using certified Italian virgin wool, pure mulberry silk, and breathable European flax linen.',
    ],
  },
  contact: {
    title: 'Client Services',
    subtitle: 'India Atelier Concierge & Fitting Inquiries',
    body: [
      'Our client concierge team is available Monday through Saturday, 10:00 AM – 8:00 PM IST for sizing guidance, garment care questions, and private appointments.',
      'Email: concierge@newway.in · Telephone: +91 22 4890 1420 · Flagship Salon: 18 Rope Walk Lane, Kala Ghoda, Fort, Mumbai 400001.',
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    subtitle: 'Data Stewardship & Transparency',
    body: [
      'New Way India respects your privacy and collects only the contact and shipping details required to fulfill your order across India and provide personalized client service.',
      'Your shopping bag state is stored locally in your browser during your session. Payment details are never persisted on our servers.',
    ],
  },
};

export function InfoModal({ topic, onClose }: InfoModalProps) {
  if (!topic) return null;
  const content = TOPIC_CONTENT[topic];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 px-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={content.title}
    >
      <div className="w-full max-w-lg border border-[#E5E5E2] bg-[#FAFAFA] p-6 shadow-2xl sm:p-8">
        <div className="flex items-start justify-between border-b border-[#E5E5E2] pb-4">
          <div>
            <p className="text-xs uppercase tracking-[0.14em] text-[#666664]">
              {content.subtitle}
            </p>
            <h2 className="mt-1 font-serif text-2xl font-normal text-[#111111]">
              {content.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${content.title}`}
            className="flex h-9 w-9 items-center justify-center text-[#111111] hover:bg-[#EFEFED]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-4 text-sm leading-relaxed text-[#444442]">
          {content.body.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-7 h-10 bg-[#111111] px-6 text-xs font-semibold uppercase tracking-[0.14em] text-white hover:bg-[#2B2B29]"
        >
          Close
        </button>
      </div>
    </div>
  );
}
