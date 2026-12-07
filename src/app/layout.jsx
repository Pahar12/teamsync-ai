import '../styles/globals.css';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';

export const metadata = {
  title: 'TeamSync — Student Capstone & Team Collaboration',
  description: 'Structured team formation, skill-based matching, task boards, and contribution tracking for university project teams.',
  keywords: 'team formation, capstone project, student collaboration, skill matching, peer reviews, academic projects',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <Navbar />
        <main style={{ flex: '1 0 auto' }}>
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
