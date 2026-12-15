type Args = { locale: string; firstName: string; jobTitle: string; companyName: string };

const COPY: Record<string, (a: Args) => { subject: string; body: string }> = {
  en: (a) => ({
    subject: `Your application for ${a.jobTitle}`,
    body: `Hi ${a.firstName},<br><br>Thank you for applying for <b>${a.jobTitle}</b> at ${a.companyName}.
After careful review of your application, the hiring team has decided not to move forward at this time.
<br><br>We wish you every success in your search.<br><br>The ${a.companyName} hiring team`,
  }),
  nl: (a) => ({
    subject: `Je sollicitatie voor ${a.jobTitle}`,
    body: `Hoi ${a.firstName},<br><br>Bedankt voor je sollicitatie voor <b>${a.jobTitle}</b> bij ${a.companyName}.
Na zorgvuldige beoordeling van je sollicitatie heeft het team besloten je op dit moment niet verder mee te nemen.
<br><br>We wensen je veel succes met je zoektocht.<br><br>Het recruitmentteam van ${a.companyName}`,
  }),
  bg: (a) => ({
    subject: `Вашата кандидатура за ${a.jobTitle}`,
    body: `Здравейте, ${a.firstName},<br><br>Благодарим ви за кандидатурата за <b>${a.jobTitle}</b> в ${a.companyName}.
След внимателен преглед на кандидатурата ви екипът реши да не продължи с нея на този етап.
<br><br>Пожелаваме ви успех в търсенето.<br><br>Екипът по подбор на ${a.companyName}`,
  }),
};

export function rejectionEmail(a: Args) {
  const { subject, body } = (COPY[a.locale] ?? COPY.en)(a);
  return { subject, html: `<div style="font-family:Inter,Arial,sans-serif;font-size:15px">${body}</div>` };
}
