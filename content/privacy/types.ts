export type PrivacyDocument = {
  title: string;
  description: string;
  updated: string;
  sections: Array<{ heading: string; paragraphs: string[] }>;
};
