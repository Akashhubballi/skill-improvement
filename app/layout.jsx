import "./globals.css";

export const metadata = {
  title: "SkillCoach — AI Interview & Skill-Gap Coach",
  description:
    "Practice real interview questions for your target role and get an instant AI-generated skill-gap report and learning path.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="font-body min-h-screen">{children}</body>
    </html>
  );
}
