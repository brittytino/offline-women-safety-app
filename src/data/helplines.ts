/** Bundled so they work offline. Last checked December 2026. */
export interface Line { name: string; number: string; what: string }
export interface Region { id: string; name: string; emergency: string; lines: Line[] }

export const CHECKED = "December 2026";

export const regions: Region[] = [
  {
    id: "IN", name: "India", emergency: "112",
    lines: [
      { name: "Women Helpline", number: "181", what: "Violence or harassment, at home or outside. Free, 24 hours. Can connect you to shelter, police and legal help." },
      { name: "National Commission for Women", number: "14490", what: "Complaints and counselling for women facing violence. Free, 24 hours." },
      { name: "Childline", number: "1098", what: "For anyone under 18, or worried about a child. Free, 24 hours." },
      { name: "Cyber crime", number: "1930", what: "Leaked images, blackmail, stalking online, fraud." },
      { name: "Tele-MANAS", number: "14416", what: "Free mental-health support in many Indian languages." },
      { name: "Ambulance", number: "108", what: "Medical emergency in most states." },
    ],
  },
  {
    id: "US", name: "United States", emergency: "911",
    lines: [
      { name: "RAINN sexual assault hotline", number: "8006564673", what: "Free and confidential, 24 hours." },
      { name: "Domestic Violence Hotline", number: "8007997233", what: "Free and confidential, 24 hours." },
      { name: "Suicide & Crisis Lifeline", number: "988", what: "Call or text, 24 hours." },
    ],
  },
  {
    id: "GB", name: "United Kingdom", emergency: "999",
    lines: [
      { name: "Rape & Sexual Abuse Support Line", number: "08085002222", what: "England and Wales, 16 and over. Free, 24 hours." },
      { name: "Domestic Abuse Helpline", number: "08082000247", what: "Run by Refuge. Free, 24 hours." },
      { name: "Childline", number: "08001111", what: "For anyone under 19. Free, 24 hours." },
    ],
  },
  {
    id: "AU", name: "Australia", emergency: "000",
    lines: [
      { name: "1800RESPECT", number: "1800737732", what: "Sexual, domestic and family violence. Free, 24 hours." },
      { name: "Lifeline", number: "131114", what: "Crisis support, 24 hours." },
      { name: "Kids Helpline", number: "1800551800", what: "Ages 5 to 25. Free, 24 hours." },
    ],
  },
  { id: "XX", name: "Another country", emergency: "112", lines: [] },
];

export const regionOf = (id: string) => regions.find((r) => r.id === id) ?? regions[0];
