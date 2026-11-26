import type { Site } from "./ru";
import { brand, contacts } from "./shared";

export const en: Site = {
  brand: {
    ...brand,
    slogan: "Corporate investigations, compliance and business protection services",
    city: "Astana, Kazakhstan",
  },
  contacts: {
    ...contacts,
    whatsappGreeting: "Hello, Alexander! I'm interested in your services.",
  },
  seo: {
    title: "Forensic & Anti-Fraud Advisory",
    description:
      "Outsourced corporate investigations, counterparty due diligence and anti-fraud controls for small and medium-sized businesses in Kazakhstan. The first consultation is free.",
    ogLocale: "en_US",
    locality: "Astana",
  },
  nav: [
    { href: "#services", label: "Services" },
    { href: "#why", label: "Why us" },
    { href: "#contact", label: "Contacts" },
  ],
  cta: {
    href: "#contact",
    label: "Free consultation",
  },
  hero: {
    title: "Forensic & Anti-Fraud Advisory",
    subtitle: "corporate investigations, compliance and business protection services",
  },
  about: {
    id: "practice",
    eyebrow: "About the practice",
    title: "An independent view of your business risks",
    paragraphs: [
      "When a company suspects abuse, theft or misconduct by employees or counterparties, it is important not to draw conclusions based on guesswork.",
      "We carry out forensic reviews to identify possible losses caused to the company through abuse of position, fraud, conflicts of interest or misconduct by employees and counterparties.",
      "We analyse documents, financial transactions, contracts and other available data to establish what happened, how the loss was caused and who may be involved.",
    ],
    competencies: [
      {
        title: "Forensics",
        text: "Investigations, gathering and recording evidence, handling cases of theft and abuse.",
      },
      {
        title: "Compliance",
        text: "Building control systems, anti-fraud and anti-corruption policies, staff training.",
      },
      {
        title: "Legal",
        text: "Evidence and materials ready for court, law enforcement or negotiations.",
      },
    ],
    audienceTitle: "Who it is for",
    audience: [
      "Owners who cannot personally oversee everything",
      "Companies preparing for a deal, investment or new partnership",
      "Businesses facing suspected theft or kickbacks",
      "Owners who want to bring order to procurement and sales",
      "Companies without an in-house compliance officer",
      "Founders involved in corporate disputes",
    ],
  },
  services: {
    id: "services",
    eyebrow: "Services",
    title: "Six areas of business protection",
    items: [
      {
        id: "01",
        title: "Corporate investigations",
        detailTitle: "Corporate investigations",
        summary: "Theft, kickbacks, conflicts of interest, employee misconduct.",
        description:
          "We find out what happened, who was involved and how to prove it. We look into signs of theft, kickbacks, conflicts of interest or employee misconduct, preserving evidence that will stand up in court or in negotiations with the responsible party.",
        example:
          "An anonymous tip-off claims that a procurement employee is receiving kickbacks from the same supplier.",
        steps: [
          "Analysis of documents, correspondence and accounting data",
          "Interviews using profiling techniques",
          "Gathering publicly available information on the people involved",
          "Identifying signs that material information is being concealed",
        ],
      },
      {
        id: "02",
        title: "Counterparty and deal due diligence",
        detailTitle: "Counterparty and deal due diligence",
        summary: "Comprehensive checks before a contract, advance payment or partnership.",
        description:
          "Before you sign a contract, pay an advance or take on a partner, we check who you are really dealing with: owners, reputation, connections, signs of a shell company, litigation and financial standing. We save your money before the deal is done.",
        example:
          "A new supplier asks for 100% prepayment on a large contract, and there is little public information about them.",
        steps: [
          "Gathering publicly available information (registers, courts, public procurement)",
          "Checking beneficial owners, affiliations and reputation",
        ],
      },
      {
        id: "03",
        title: "Procurement and sales protection",
        detailTitle: "Procurement and sales protection",
        summary: "Inflated prices, collusion with suppliers and buyers, sham tenders.",
        description:
          "We identify and shut down kickback schemes, price inflation, collusion with suppliers, sham tenders and diversion of goods to insiders. We review procurement procedures and propose simple controls that reduce the risk of it happening again.",
        example:
          "One supplier's prices are consistently above market, yet it wins the tender every time.",
        steps: [
          "Analysis of procurement documents and tender history",
          "Identifying signs of collusion and hidden affiliations between bidders",
          "Checking contact details and chains of intermediaries",
          "Interviews with procurement staff using profiling techniques",
        ],
      },
      {
        id: "04",
        title: "Loss recovery",
        detailTitle: "Loss recovery: gathering evidence",
        summary: "Recording the facts, calculating the loss, documents for court and negotiations.",
        description:
          "If a loss has already occurred, we help record the facts, calculate the amount and prepare documents for court, the police, the economic investigations service or for negotiating voluntary compensation with the person responsible.",
        example:
          "A stock count reveals a large shortage of goods at the warehouse, and the person responsible has not been identified.",
        steps: [
          "Analysis of primary documents and accounting data",
          "Interviews with financially accountable staff",
          "Organising the evidence and calculating the loss",
        ],
      },
      {
        id: "05",
        title: "Anti-fraud framework",
        detailTitle: "Anti-fraud and anti-corruption framework",
        summary: "Anti-fraud policy, segregation of duties, regular checks.",
        description:
          "We set up simple, practical rules for your company: an anti-fraud policy, segregation of duties and regular reviews of the business's weak spots. Not box-ticking compliance, but a working tool sized to your company.",
        example:
          "The company is growing, but decisions are still made on trust, without any segregation of duties.",
        steps: [
          "Diagnosing documents and processes for weak spots",
          "Drafting anti-fraud and anti-corruption policies",
          "Introducing segregation of duties and regular checks",
          "Training staff to recognise the signs of fraud",
        ],
      },
      {
        id: "06",
        title: "Whistleblowing hotline",
        detailTitle: "Whistleblowing hotline for employees and partners",
        summary: "An anonymous reporting channel with end-to-end handling of reports.",
        description:
          "We launch and run an anonymous channel where employees, customers or suppliers can report misconduct without fear of consequences. Handling of reports, initial review and recommendations, end to end.",
        example:
          "An employee suspects their manager of misconduct but is afraid to raise it directly.",
        steps: [
          "Setting up an anonymous reporting channel",
          "Initial analysis of documents and circumstances of the report",
          "Interviews with the whistleblower and the people involved",
          "Recommendations based on the initial review",
        ],
      },
    ],
  },
  method: {
    id: "method",
    eyebrow: "Methodology",
    title: "How a project works",
    steps: [
      {
        title: "Request and introductory meeting",
        text: "We discuss the situation, the goals of the review and the format of cooperation, and sign an NDA.",
      },
      {
        title: "Information gathering",
        text: "Documents, open sources, social media, registers and interviews, depending on the task.",
      },
      {
        title: "Analysis and verification",
        text: "We cross-check facts and identify inconsistencies, risks of unlawful conduct and signs of concealment.",
      },
      {
        title: "Report and recommendations",
        text: "We record our findings in a form suitable for court, negotiations or internal decisions.",
      },
    ],
    note: "Confidentiality and data protection are ensured at every stage: NDA, restricted access to materials and secure storage of evidence.",
  },
  why: {
    id: "why",
    eyebrow: "Why us",
    title: "Expertise without an in-house team",
    items: [
      {
        title: "Cost-effective services",
        text: "Work tailored to the task and your budget, with flexible payment terms.",
      },
      {
        title: "Real hands-on experience",
        text: "We focus on results rather than formal reports: identifying risks, protecting the owner's interests and preserving their assets.",
      },
      {
        title: "Confidentiality",
        text: "NDA, a limited circle of people with access to materials and careful handling of sensitive information.",
      },
      {
        title: "Court-ready evidence",
        text: "Legal training allows us to record facts in a form suitable for proceedings from the start.",
      },
    ],
  },
  specialist: {
    id: "specialist",
    eyebrow: "Specialist",
    name: "Alexander Blinov",
    role: "Forensic Manager · Compliance and corporate investigations specialist",
    photo: "",
    photoAlt: "Alexander Blinov, forensic and compliance specialist",
    bio: "More than 18 years of experience on both the business and government side in law, compliance and corporate investigations. I conduct internal investigations into fraud, corruption and bribery, and set up counterparty due diligence and anti-fraud control systems. I use OSINT methods, document analysis and interviews with elements of profiling and deception detection.",
    facts: [
      { value: "18 years", label: "of experience" },
      { value: "6", label: "service areas" },
      { value: "ICA · PwC · KPMG", label: "certification" },
    ],
    linkedin: "",
  },
  contact: {
    id: "contact",
    eyebrow: "Consultation",
    title: "Let's discuss what kind of review your business needs right now",
    subtitle:
      "The first consultation is free: we will look at your situation and suggest a format, either a one-off review or ongoing support.",
    steps: [
      "A short call to describe the situation",
      "A proposal on scope and timing",
      "Work begins and first results",
    ],
    form: {
      name: "Name",
      phone: "Phone",
      email: "Email",
      comment: "Comment",
      commentPlaceholder: "Briefly describe the situation",
      emailHint: "optional",
      consent: "I agree to the processing of my personal data",
      privacy: "Privacy policy",
      submit: "Send request",
      sending: "Sending…",
      successTitle: "Thank you, your request has been received.",
      successText: "We will get back to you within one business day.",
      whatsapp: "Message us on WhatsApp",
    },
  },
  footer: {
    rights: "All rights reserved.",
    privacy: "Privacy policy",
  },
  ui: {
    skipLink: "Skip to content",
    mainMenu: "Main menu",
    mobileMenu: "Mobile menu",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    language: "Site language",
    close: "Close",
    footerContacts: "Contacts",
    footerConnect: "Get in touch",
    service: {
      label: "Service",
      more: "Learn more",
      example: "Case example",
      howWeWork: "How we identify risks",
      apply: "Request a consultation",
    },
    form: {
      errors: {
        name: "Please enter your name",
        nameLong: "The name is too long",
        phone: "Enter the phone number in the format +7 (___) ___-__-__",
        consent: "Consent to personal data processing is required",
        email: "Please check the email address",
        comment: "Please shorten the comment to 2000 characters",
      },
      failed: "Could not save the request. Message us on WhatsApp and we'll reply there.",
      offline: "No connection. The request was not saved. Message us on WhatsApp.",
      conflict: "This submission was already used. Refresh the page to send another request.",
      tooMany: "Too many requests. Message us on WhatsApp or try again later.",
      fallbackText: "To make sure your request reaches us, send it via WhatsApp. The message is ready.",
      fallbackButton: "Send via WhatsApp",
      noscript: "To submit the form, enable JavaScript or message us on WhatsApp.",
    },
    gate: {
      eyebrow: "Contacts",
      title: "Message us on WhatsApp",
      text: "Leave your name and phone number, and a WhatsApp chat with us will open.",
      submit: "Go to WhatsApp",
      sending: "Opening…",
      doneTitle: "Thank you, your contact was saved.",
      doneText: "Opening WhatsApp. If the chat didn't open, tap the button below.",
      missedTitle: "Chat opened, contact was not saved",
      notStored: "We could not store your name and phone on the site. Send the WhatsApp message with the button below.",
      open: "Open WhatsApp",
    },
    chat: {
      subtitle: "Online consultant",
      greeting:
        "Hello! I'm the FORENSIC PARTNER online consultant. Tell me what happened, and I'll explain how we can help.",
      placeholder: "Type a message",
      messageLabel: "Message",
      send: "Send",
      attach: "Attach",
      attachImage: "Image",
      attachFile: "File",
      attachHint: "Photos, documents, spreadsheets, PDF — up to 10 MB",
      removeAttachment: "Remove file",
      retry: "Retry",
      typing: "Typing…",
      open: "Open chat",
      close: "Close chat",
      whatsapp: "Message us on WhatsApp",
      errors: {
        fileSize: "The file is too large: 10 MB maximum.",
        imageRead: "Couldn't open the image. Try JPG or PNG.",
        fileRead: "Couldn't read the file. Try another one.",
        timeout: "The consultant didn't respond in time. Try again or message us on WhatsApp.",
        busy: "Too many messages. Please message us on WhatsApp.",
        unavailable: "The consultant is unavailable right now. Please message us on WhatsApp.",
        failed: "Couldn't get a reply. Try again or message us on WhatsApp.",
        offline: "No connection to the site. Check your internet and tap Retry.",
      },
    },
    whatsapp: {
      leadIntro: "Hello, Alexander! I'd like to book a consultation.",
      name: "Name",
      phone: "Phone",
      email: "Email",
      situation: "Situation",
    },
    privacyPage: {
      eyebrow: "Documents",
      updated: "Last updated:",
    },
    notFound: {
      title: "Page not found",
      text: "This page doesn't exist. Go back to the home page or request a consultation.",
      home: "Back to home",
    },
  },
};
