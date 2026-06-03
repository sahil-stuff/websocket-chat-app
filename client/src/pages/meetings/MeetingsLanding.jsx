/**
 * MeetingsLanding Component
 * 
 * Professional landing page for Meetings & Webinars platform
 * Redesigned to match Google Stitch Meetings design specifications
 * 
 * Design: screens/meetings/landing_page/code.html
 */

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import CreateMeetingModal from '../../components/meetings/CreateMeetingModal';
import meetingsAPI from '../../services/meetingsAPI';
import toast from 'react-hot-toast';

const MeetingsLanding = () => {
  const navigate = useNavigate();
  const [showCreateModal, setShowCreateModal] = useState(false);

  const handleCreateMeeting = async (meetingData) => {
    try {
      const response = await meetingsAPI.createMeeting(meetingData);
      const newMeeting = response.data?.meeting;
      
      if (!newMeeting || !newMeeting._id) {
        toast.error('Meeting created but data is invalid');
        return;
      }
      
      toast.success('Meeting created! Joining now...');
      setShowCreateModal(false);
      navigate(`/meetings/${newMeeting._id}`);
    } catch (error) {
      console.error('Error creating meeting:', error);
      toast.error('Failed to create meeting');
    }
  };

  return (
    <div className="min-h-screen bg-background-light dark:bg-background-dark font-display text-slate-900 dark:text-slate-100 selection:bg-primary/30">
      {/* Navigation Bar */}
      <nav className="fixed top-0 left-0 right-0 z-50 backdrop-blur-md bg-background-dark/70 border-b border-white/5">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/')}
              className="flex items-center justify-center w-10 h-10 rounded-full hover:bg-white/10 transition-colors text-slate-400 hover:text-white"
              aria-label="Go back to home"
            >
              <span className="material-symbols-outlined">arrow_back</span>
            </button>
            <div className="w-10 h-10 bg-gradient-to-br from-primary to-[#5a92ff] rounded-lg flex items-center justify-center shadow-lg shadow-primary/20">
              <span className="material-symbols-outlined text-white text-2xl">grid_view</span>
            </div>
            <span className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">Stitch Meetings</span>
          </div>
          <div className="hidden md:flex items-center gap-10">
            <a className="text-sm font-medium hover:text-primary transition-colors" href="#">Features</a>
            <a className="text-sm font-medium hover:text-primary transition-colors" href="#">Solutions</a>
            <a className="text-sm font-medium hover:text-primary transition-colors" href="#">Pricing</a>
            <a className="text-sm font-medium hover:text-primary transition-colors" href="#">Resources</a>
          </div>
          <div className="flex items-center gap-4">
            <button className="hidden sm:block px-6 py-2.5 text-sm font-semibold hover:bg-white/5 rounded-lg transition-all">
              Login
            </button>
            <button className="bg-gradient-to-r from-primary to-[#5a92ff] px-6 py-2.5 text-sm font-bold text-white rounded-lg shadow-lg shadow-primary/25 hover:opacity-90 transition-all">
              Get Started
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="relative pt-20 overflow-hidden">
        {/* Background Elements */}
        <div className="absolute inset-0 -z-10">
          <div className="absolute inset-0" style={{
            background: 'radial-gradient(circle at 20% 30%, rgba(13, 89, 242, 0.15) 0%, transparent 40%), radial-gradient(circle at 80% 70%, rgba(73, 19, 236, 0.15) 0%, transparent 40%)'
          }}></div>
        </div>
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-full max-w-4xl aspect-square bg-primary/5 blur-[120px] rounded-full -z-10"></div>

        <section className="relative min-h-[calc(100vh-80px)] flex flex-col items-center justify-center px-6 py-20 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full backdrop-blur-md bg-white/5 dark:bg-white/5 border border-white/10 mb-8 text-sm font-medium animate-pulse">
            <span className="flex h-2 w-2 rounded-full bg-primary"></span>
            v2.0 is now live with 4K support
          </div>

          <h1 className="text-5xl md:text-7xl lg:text-8xl font-black tracking-tight mb-8 max-w-5xl leading-[1.1]">
            Professional Meetings & 
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-brand-purple"> Webinars Platform</span>
          </h1>

          <p className="text-lg md:text-xl text-slate-600 dark:text-slate-400 max-w-2xl mb-12 leading-relaxed">
            Host HD video conferences, webinars, and collaborative sessions with enterprise-grade security and seamless screen sharing.
          </p>

          <div className="flex flex-col sm:flex-row items-center gap-4 w-full justify-center">
            <button
              onClick={() => setShowCreateModal(true)}
              className="w-full sm:w-auto bg-gradient-to-r from-primary to-[#5a92ff] px-10 py-5 rounded-xl text-white font-bold text-lg shadow-xl shadow-primary/30 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2"
            >
              <span className="material-symbols-outlined">video_call</span>
              Create Meeting
            </button>
            <button
              onClick={() => navigate('/meetings/discover')}
              className="w-full sm:w-auto backdrop-blur-md bg-white/5 dark:bg-white/5 border border-white/10 px-10 py-5 rounded-xl font-bold text-lg hover:bg-white/10 transition-all flex items-center justify-center gap-2"
            >
              <span className="material-symbols-outlined">explore</span>
              Browse Meetings
            </button>
          </div>

          {/* Hero Image/Mockup */}
          <div className="mt-20 relative w-full max-w-5xl group">
            <div className="absolute inset-0 bg-gradient-to-r from-primary to-brand-purple opacity-20 blur-3xl group-hover:opacity-30 transition-opacity"></div>
            <div className="relative backdrop-blur-md bg-white/5 dark:bg-white/5 border border-white/10 rounded-2xl p-2 md:p-4 overflow-hidden shadow-2xl">
              <img
                alt="Dashboard Preview"
                className="w-full h-auto rounded-xl"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuDBsZhfmMEE5rEtFsN2kfJyE8qBIXNfgpbNIvd9MzvLtEHrFjsDJlNwbnXQHH449_39BnHt1Oq_ufDHnFM4l-LJyd49FLagAjtnFxoWPpGJteUO6msJLNq3FW5HNaXsUNCa4pScIjF5J56Ai7ImxqIO0pluJLuChe-CHtm1ImHTw_y-wmrjklgsMzAvUc8GxjkcOXL_3-QG3OW4ZWK_fEprmot4FPoTZaXPTQr695CFHedEdgL2xbNHe3svrFO_aVrpGqVFdb9PNbM6"
              />
            </div>
          </div>
        </section>

        {/* Stats Section */}
        <section className="max-w-7xl mx-auto px-6 py-24">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="backdrop-blur-md bg-white/5 dark:bg-white/5 border border-white/10 p-8 rounded-2xl text-center group hover:border-primary/50 transition-colors">
              <div className="text-4xl md:text-5xl font-black text-primary mb-2">50,000+</div>
              <p className="text-slate-500 dark:text-slate-400 font-medium uppercase tracking-widest text-xs">Active Participants</p>
              <div className="mt-4 flex items-center justify-center gap-1 text-emerald-500 text-sm font-bold">
                <span className="material-symbols-outlined text-sm">trending_up</span>
                +12% monthly growth
              </div>
            </div>
            <div className="backdrop-blur-md bg-white/5 dark:bg-white/5 border border-white/10 p-8 rounded-2xl text-center group hover:border-primary/50 transition-colors">
              <div className="text-4xl md:text-5xl font-black text-primary mb-2">99.9%</div>
              <p className="text-slate-500 dark:text-slate-400 font-medium uppercase tracking-widest text-xs">Platform Uptime</p>
              <div className="mt-4 flex items-center justify-center gap-1 text-emerald-500 text-sm font-bold">
                <span className="material-symbols-outlined text-sm">check_circle</span>
                Enterprise Reliable
              </div>
            </div>
            <div className="backdrop-blur-md bg-white/5 dark:bg-white/5 border border-white/10 p-8 rounded-2xl text-center group hover:border-primary/50 transition-colors">
              <div className="text-4xl md:text-5xl font-black text-primary mb-2">200+</div>
              <p className="text-slate-500 dark:text-slate-400 font-medium uppercase tracking-widest text-xs">Countries Covered</p>
              <div className="mt-4 flex items-center justify-center gap-1 text-emerald-500 text-sm font-bold">
                <span className="material-symbols-outlined text-sm">public</span>
                Global Low Latency
              </div>
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section className="max-w-7xl mx-auto px-6 py-24 mb-24">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-bold mb-6">Enterprise-Grade Features</h2>
            <p className="text-slate-500 dark:text-slate-400 max-w-2xl mx-auto">
              Everything you need for seamless collaboration. Experience crystal clear communication with our glassmorphism-inspired interface.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { icon: 'videocam', title: 'HD Video', desc: 'Crystal clear 4K streaming for every participant, regardless of location with adaptive bitrate streaming.' },
              { icon: 'present_to_all', title: 'Screen Sharing', desc: 'Ultra-low latency collaborative tools for real-time document editing, whiteboarding and multi-screen sharing.' },
              { icon: 'cloud_upload', title: 'Cloud Recording', desc: 'One-click saving to the Stitch Cloud with automated AI transcription, summaries, and meeting indexing.' },
              { icon: 'security', title: 'Secure by Design', desc: 'End-to-end encryption, waiting rooms, and advanced host controls keep your sensitive meetings private.' },
              { icon: 'groups', title: 'Webinar Suite', desc: 'Host up to 10,000 attendees with interactive Q&A, live polling, and custom registration pages.' },
              { icon: 'integration_instructions', title: 'Deep Integrations', desc: 'Seamlessly connect with Slack, Google Workspace, Microsoft 365, and your existing CRM tools.' }
            ].map((feature, index) => (
              <div key={index} className="backdrop-blur-md bg-white/5 dark:bg-white/5 border border-white/10 p-10 rounded-2xl group hover:bg-white/[0.08] transition-all">
                <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-8 group-hover:scale-110 transition-transform">
                  <span className="material-symbols-outlined text-primary text-4xl">{feature.icon}</span>
                </div>
                <h3 className="text-2xl font-bold mb-4">{feature.title}</h3>
                <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
                  {feature.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* CTA Section */}
        <section className="max-w-7xl mx-auto px-6 pb-24">
          <div className="relative backdrop-blur-md bg-white/5 dark:bg-white/5 border border-white/10 p-12 md:p-20 rounded-[2.5rem] overflow-hidden text-center">
            <div className="absolute inset-0 bg-gradient-to-r from-primary to-brand-purple opacity-10 -z-10"></div>
            <div className="absolute -top-24 -right-24 w-64 h-64 bg-primary/20 blur-[80px] rounded-full"></div>
            <h2 className="text-4xl md:text-5xl font-black mb-8">Ready to elevate your meetings?</h2>
            <p className="text-lg text-slate-500 dark:text-slate-400 mb-10 max-w-xl mx-auto">
              Join over 10,000 companies who trust Stitch for their global communication needs.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <button
                onClick={() => setShowCreateModal(true)}
                className="w-full sm:w-auto bg-gradient-to-r from-primary to-[#5a92ff] px-8 py-4 rounded-xl text-white font-bold shadow-xl shadow-primary/30 hover:opacity-90 transition-all"
              >
                Get Started for Free
              </button>
              <button className="w-full sm:w-auto px-8 py-4 rounded-xl border border-white/10 hover:bg-white/5 font-bold transition-all">
                Schedule a Demo
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/5 py-12">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-12 mb-16">
            <div className="col-span-2">
              <div className="flex items-center gap-2 mb-6">
                <div className="w-8 h-8 bg-gradient-to-br from-primary to-[#5a92ff] rounded-lg flex items-center justify-center">
                  <span className="material-symbols-outlined text-white text-xl">grid_view</span>
                </div>
                <span className="text-lg font-bold">Stitch Meetings</span>
              </div>
              <p className="text-slate-500 dark:text-slate-400 max-w-xs mb-6">
                The next generation of video conferencing, built for speed and security.
              </p>
            </div>
            <div>
              <h4 className="font-bold mb-6">Product</h4>
              <ul className="space-y-4 text-slate-500 dark:text-slate-400">
                <li><a className="hover:text-primary transition-colors" href="#">Meetings</a></li>
                <li><a className="hover:text-primary transition-colors" href="#">Webinars</a></li>
                <li><a className="hover:text-primary transition-colors" href="#">Chat</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold mb-6">Company</h4>
              <ul className="space-y-4 text-slate-500 dark:text-slate-400">
                <li><a className="hover:text-primary transition-colors" href="#">About Us</a></li>
                <li><a className="hover:text-primary transition-colors" href="#">Careers</a></li>
                <li><a className="hover:text-primary transition-colors" href="#">Blog</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold mb-6">Resources</h4>
              <ul className="space-y-4 text-slate-500 dark:text-slate-400">
                <li><a className="hover:text-primary transition-colors" href="#">Support</a></li>
                <li><a className="hover:text-primary transition-colors" href="#">Security</a></li>
                <li><a className="hover:text-primary transition-colors" href="#">API Docs</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold mb-6">Legal</h4>
              <ul className="space-y-4 text-slate-500 dark:text-slate-400">
                <li><a className="hover:text-primary transition-colors" href="#">Privacy</a></li>
                <li><a className="hover:text-primary transition-colors" href="#">Terms</a></li>
                <li><a className="hover:text-primary transition-colors" href="#">Cookie Policy</a></li>
              </ul>
            </div>
          </div>
          <div className="flex flex-col md:flex-row items-center justify-between pt-8 border-t border-white/5 text-sm text-slate-500">
            <p>© 2024 Stitch Meetings Inc. All rights reserved.</p>
            <div className="flex gap-6 mt-4 md:mt-0">
              <a className="hover:text-primary transition-colors" href="#">Twitter</a>
              <a className="hover:text-primary transition-colors" href="#">LinkedIn</a>
              <a className="hover:text-primary transition-colors" href="#">GitHub</a>
            </div>
          </div>
        </div>
      </footer>

      {/* Create Meeting Modal */}
      <CreateMeetingModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreate={handleCreateMeeting}
      />
    </div>
  );
};

export default MeetingsLanding;
