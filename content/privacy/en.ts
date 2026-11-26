import { en as site } from "../en";
import type { PrivacyDocument } from "./types";

export const privacyEn: PrivacyDocument = {
  title: "Privacy policy",
  description:
    "How FORENSIC PARTNER processes the personal data of website visitors when they send a request or use the chat.",
  updated: "26 November 2026",
  sections: [
    {
      heading: "1. General provisions",
      paragraphs: [
        `This policy describes how ${site.brand.legalName} (the "Operator"), operating under the ${site.brand.name} brand, processes the personal data of website visitors.`,
        "The policy has been prepared in accordance with Law of the Republic of Kazakhstan No. 94-V of 21 May 2013 “On Personal Data and Their Protection”.",
        `BIN/IIN: ${site.brand.bin}. Address: ${site.brand.address}, ${site.brand.city}.`,
      ],
    },
    {
      heading: "2. What data we process",
      paragraphs: [
        "When you send a consultation request, we receive your name, phone number, email address (if provided) and the text of your comment about the situation.",
        "Before you go to WhatsApp from the website, we ask for your name and phone number and store them in the request database. If saving fails, the site says so; you can still open WhatsApp separately.",
        "You can ask questions in the online chat without giving your name or phone number. Message text and attached files are passed to OpenAI solely to generate a response. The conversation is not stored in the request database and is not passed to a specialist.",
        "Technical data, such as analytics cookies, is processed only if Yandex.Metrica or another analytics tool is enabled on the website. It helps us understand how the website is used and is not used to identify a specific person in a request.",
      ],
    },
    {
      heading: "3. Purposes of processing",
      paragraphs: [
        "Data from the request form is needed to contact you, hold an initial consultation and propose a format of work: a one-off review or ongoing support. Requests are stored in the Operator's request database.",
        "We do not use this information for mailings, do not pass it to third parties for advertising and do not sell contact databases.",
      ],
    },
    {
      heading: "4. Legal basis",
      paragraphs: [
        "The basis for processing is your consent, which you give by ticking the corresponding box in the request form. A request cannot be sent without consent.",
        "The chat is separate from the form: you send the message and files yourself, and they are used only to generate an automatic reply.",
        "You can withdraw your consent by writing to the Operator's contact email address. Withdrawal does not affect the lawfulness of processing carried out before it was received.",
      ],
    },
    {
      heading: "5. Who data may be shared with",
      paragraphs: [
        "Requests are stored in the Operator's request database. A notification may also be sent by email, via Telegram or through a form-handling service, depending on the channel in use.",
        "Message text and files from the online chat are received only by OpenAI, and only for as long as it takes to generate a response.",
        "If you write to us yourself via WhatsApp, Telegram or email, the message is processed by the relevant messaging service under its own rules. The Operator receives only what you send.",
        "We do not disclose data to government authorities except in cases expressly provided for by the legislation of the Republic of Kazakhstan.",
      ],
    },
    {
      heading: "6. Retention period",
      paragraphs: [
        "Contact details and request text are kept while the consultation correspondence is ongoing and for the period needed to record the request, but no longer than necessary for that purpose, unless a longer period is required by law.",
        "After you withdraw consent or at your request, the data is deleted or anonymised, unless its further storage is required by law.",
      ],
    },
    {
      heading: "7. Your rights",
      paragraphs: [
        "You have the right to know what data the Operator holds about you, to request that it be corrected, blocked or destroyed if it is incomplete, outdated or processed unlawfully, and to withdraw your consent.",
        `You can send a request to ${site.contacts.email} or call ${site.contacts.phoneDisplay}. Please include your name and preferred contact method so that we can identify you and respond.`,
      ],
    },
    {
      heading: "8. How we protect data",
      paragraphs: [
        "The public website is served over HTTPS so that the password and requests are not sent in clear text. Only the Operator can open requests: a password, and a session cookie that page scripts cannot read.",
        "Materials from reviews and investigations are governed separately: a non-disclosure agreement is signed before work begins, access to materials is restricted and evidence is stored separately from marketing requests.",
      ],
    },
    {
      heading: "9. Operator contact details",
      paragraphs: [
        `${site.brand.legalName}, BIN/IIN ${site.brand.bin}.`,
        `${site.brand.address}, ${site.brand.city}.`,
        `Phone: ${site.contacts.phoneDisplay}. Email: ${site.contacts.email}.`,
      ],
    },
  ],
};
