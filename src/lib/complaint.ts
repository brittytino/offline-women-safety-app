export type To = "police" | "work" | "cyber";
export interface Incident { to: To; name: string; phone: string; what: string; when: string; where: string; who: string; proof: string }

const head: Record<To, { to: string; subject: string; ask: string }> = {
  police: {
    to: "The Officer in Charge\n[Name of police station]", subject: "Complaint and request to register an FIR",
    ask: "I request you to register an FIR, give me a free copy of it, and take action under the law. If this happened outside your area, please register it as a Zero FIR and transfer it.",
  },
  work: {
    to: "The Presiding Officer, Internal Committee\n[Name of workplace or college]", subject: "Complaint of sexual harassment at the workplace",
    ask: "I request the Committee to inquire into this complaint under the Sexual Harassment of Women at Workplace Act, 2013, to keep my identity confidential, and to protect me from any retaliation during the inquiry.",
  },
  cyber: {
    to: "The Officer in Charge, Cyber Crime Cell\n[City]", subject: "Complaint of online harassment or abuse",
    ask: "I request you to register this complaint, preserve the electronic evidence, have the content taken down, and take action under the law.",
  },
};
const or = (s: string, blank: string) => s.trim() || blank;

/** A plain complaint letter. Blanks stay in [brackets] so nothing is invented. */
export function complaint(i: Incident, today = new Date()) {
  const h = head[i.to];
  return [
    `Date: ${today.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}`,
    `To\n${h.to}`, `Subject: ${h.subject}`, "Sir or Madam,",
    `My name is ${or(i.name, "[your name]")}. I want to report the following.`,
    `When: ${or(i.when, "[date and time]")}\nWhere: ${or(i.where, "[place, app or website]")}\nWho: ${or(i.who, "Not known to me")}`,
    `What happened:\n${or(i.what, "[describe it in your own words]")}`,
    i.proof.trim() && `Evidence and witnesses: ${i.proof.trim()}`,
    h.ask, `Yours sincerely,\n${or(i.name, "[your name]")}\nPhone: ${or(i.phone, "[your phone number]")}`,
  ].filter(Boolean).join("\n\n");
}
