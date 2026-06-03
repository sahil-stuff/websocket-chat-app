import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  XMarkIcon,
  HeartIcon,
  CalendarIcon,
  BuildingStorefrontIcon,
  UserGroupIcon,
  MapPinIcon,
  ArrowRightIcon,
  MicrophoneIcon
} from '@heroicons/react/24/outline';

/**
 * ServicesPanel - Shows all available map services
 * Allows users to register/login for each service
 */
function ServicesPanel({ isOpen, onClose }) {
  const navigate = useNavigate();

  const services = [
    {
      id: 'dating',
      name: 'Dating',
      icon: '💕',
      IconComponent: HeartIcon,
      description: 'Find matches nearby and connect with people',
      color: 'from-pink-500 to-rose-500',
      bgColor: 'bg-pink-500/10',
      borderColor: 'border-pink-500/30',
      route: '/dating',
      registerRoute: '/dating/create-profile',
      features: ['Match with nearby users', 'Real-time location', 'Privacy controls', 'Smart matching']
    },
    {
      id: 'events',
      name: 'Events',
      icon: '🎉',
      IconComponent: CalendarIcon,
      description: 'Discover and create events happening around you',
      color: 'from-orange-500 to-amber-500',
      bgColor: 'bg-orange-500/10',
      borderColor: 'border-orange-500/30',
      route: '/events',
      registerRoute: '/events/create',
      features: ['Find local events', 'Create your own', 'RSVP instantly', 'Meet new people']
    },
    {
      id: 'businesses',
      name: 'Businesses',
      icon: '🏪',
      IconComponent: BuildingStorefrontIcon,
      description: 'Explore local businesses and services',
      color: 'from-blue-500 to-cyan-500',
      bgColor: 'bg-blue-500/10',
      borderColor: 'border-blue-500/30',
      route: '/businesses',
      registerRoute: '/businesses/register',
      features: ['Discover nearby shops', 'Read reviews', 'Get directions', 'Special offers']
    },
    {
      id: 'groups',
      name: 'Groups',
      icon: '👥',
      IconComponent: UserGroupIcon,
      description: 'Join communities and interest groups',
      color: 'from-purple-500 to-indigo-500',
      bgColor: 'bg-purple-500/10',
      borderColor: 'border-purple-500/30',
      route: '/groups',
      registerRoute: '/groups/create',
      features: ['Find your tribe', 'Create groups', 'Share locations', 'Group activities']
    },
    {
      id: 'voice',
      name: 'Voice Channels',
      icon: '🎙️',
      IconComponent: MicrophoneIcon,
      description: 'Join voice conversations and audio rooms',
      color: 'from-indigo-500 to-violet-500',
      bgColor: 'bg-indigo-500/10',
      borderColor: 'border-indigo-500/30',
      route: '/voice-channels',
      registerRoute: '/voice-channels/create',
      features: ['Live audio rooms', 'Topic discussions', 'Join instantly', 'Meet speakers']
    }
  ];

  const handleServiceClick = (service) => {
    navigate(service.route);
    onClose();
  };

  const handleRegisterClick = (service, e) => {
    e.stopPropagation();
    navigate(service.registerRoute);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/50 z-[1400] transition-opacity duration-300"
        onClick={onClose}
      />

      {/* Panel */}
      <div 
        className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[90%] max-w-4xl max-h-[85vh] z-[1500] overflow-y-auto"
        style={{
          background: 'rgba(20, 20, 35, 0.95)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          borderRadius: '24px',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          boxShadow: '0 20px 60px rgba(0, 0, 0, 0.8)'
        }}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 px-6 py-5 border-b border-white/10"
          style={{
            background: 'rgba(20, 20, 35, 0.95)',
            backdropFilter: 'blur(20px)'
          }}
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-white flex items-center gap-3">
                <MapPinIcon className="w-7 h-7 text-indigo-400" />
                Map Services
              </h2>
              <p className="text-sm text-white/60 mt-1">
                Explore and register for location-based services
              </p>
            </div>
            <button
              onClick={onClose}
              className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-white/70 hover:bg-white/20 transition"
              aria-label="Close"
            >
              <XMarkIcon className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Services Grid */}
        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          {services.map((service) => (
            <div
              key={service.id}
              className={`relative overflow-hidden rounded-2xl border ${service.borderColor} ${service.bgColor} p-6 cursor-pointer hover:scale-[1.02] transition-all duration-300 group`}
              onClick={() => handleServiceClick(service)}
            >
              {/* Gradient Background */}
              <div 
                className={`absolute inset-0 bg-gradient-to-br ${service.color} opacity-0 group-hover:opacity-10 transition-opacity duration-300`}
              />

              {/* Content */}
              <div className="relative z-10">
                {/* Icon & Title */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${service.color} flex items-center justify-center text-2xl shadow-lg`}>
                      {service.icon}
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-white">
                        {service.name}
                      </h3>
                      <p className="text-xs text-white/50 mt-0.5">
                        Tap to explore
                      </p>
                    </div>
                  </div>
                  <ArrowRightIcon className="w-5 h-5 text-white/40 group-hover:text-white/70 group-hover:translate-x-1 transition-all" />
                </div>

                {/* Description */}
                <p className="text-sm text-white/70 mb-4">
                  {service.description}
                </p>

                {/* Features */}
                <div className="space-y-2 mb-4">
                  {service.features.map((feature, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-xs text-white/60">
                      <div className={`w-1.5 h-1.5 rounded-full bg-gradient-to-r ${service.color}`} />
                      {feature}
                    </div>
                  ))}
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2">
                  <button
                    onClick={(e) => handleRegisterClick(service, e)}
                    className={`flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r ${service.color} text-white text-sm font-semibold hover:shadow-lg transition-all`}
                  >
                    Get Started
                  </button>
                  <button
                    onClick={() => handleServiceClick(service)}
                    className="px-4 py-2.5 rounded-xl bg-white/10 text-white text-sm font-semibold hover:bg-white/20 transition-all"
                  >
                    View
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-white/10 text-center">
          <p className="text-xs text-white/40">
            All services use your location to provide personalized experiences
          </p>
        </div>
      </div>
    </>
  );
}

export default ServicesPanel;
