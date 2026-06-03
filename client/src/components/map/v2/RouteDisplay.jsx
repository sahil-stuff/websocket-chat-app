import { useState } from 'react';

export default function RouteDisplay({ route }) {
  const [selectedRouteIndex, setSelectedRouteIndex] = useState(0);
  const [showSteps, setShowSteps] = useState(false);

  if (!route || !route.routes || route.routes.length === 0) {
    return null;
  }

  const selectedRoute = route.routes[selectedRouteIndex];
  const leg = selectedRoute.legs[0];

  // Strip HTML tags from instructions
  const stripHtml = (html) => {
    const tmp = document.createElement('DIV');
    tmp.innerHTML = html;
    return tmp.textContent || tmp.innerText || '';
  };

  return (
    <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-xl border border-slate-200/50 dark:border-white/10 p-6">
      <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">
        Route Details
      </h2>

      {/* Route Summary */}
      <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
        <div className="flex items-center justify-between mb-2">
          <span className="text-2xl font-bold text-blue-900 dark:text-blue-300">
            {leg.distance.text}
          </span>
          <span className="text-lg font-semibold text-blue-700 dark:text-blue-400">
            {leg.duration.text}
          </span>
        </div>
        <div className="text-sm text-blue-800 dark:text-blue-400">
          <p>From: {leg.start_address}</p>
          <p>To: {leg.end_address}</p>
        </div>
      </div>

      {/* Alternative Routes */}
      {route.routes.length > 1 && (
        <div className="mb-6">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-2">
            Alternative Routes
          </h3>
          <div className="space-y-2">
            {route.routes.map((r, index) => (
              <button
                key={index}
                onClick={() => setSelectedRouteIndex(index)}
                className={`w-full p-3 rounded-lg transition-colors text-left ${
                  selectedRouteIndex === index
                    ? 'bg-[#0d59f2] text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">
                    Route {index + 1}
                  </span>
                  <div className="text-xs">
                    <span>{r.legs[0].distance.text}</span>
                    <span className="mx-2">•</span>
                    <span>{r.legs[0].duration.text}</span>
                  </div>
                </div>
                {r.summary && (
                  <p className="text-xs mt-1 opacity-80">
                    via {r.summary}
                  </p>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Turn-by-Turn Directions */}
      <div>
        <button
          onClick={() => setShowSteps(!showSteps)}
          className="w-full flex items-center justify-between p-3 bg-slate-100 dark:bg-slate-800 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors mb-2"
        >
          <span className="text-sm font-semibold text-slate-900 dark:text-white">
            Turn-by-Turn Directions ({leg.steps.length} steps)
          </span>
          <span className="material-symbols-outlined text-slate-600 dark:text-slate-400">
            {showSteps ? 'expand_less' : 'expand_more'}
          </span>
        </button>

        {showSteps && (
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {leg.steps.map((step, index) => (
              <div
                key={index}
                className="flex gap-3 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg"
              >
                {/* Step Number */}
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-[#0d59f2] text-white flex items-center justify-center text-sm font-bold">
                  {index + 1}
                </div>

                {/* Step Details */}
                <div className="flex-1">
                  <p className="text-sm text-slate-900 dark:text-white mb-1">
                    {stripHtml(step.instructions)}
                  </p>
                  <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-400">
                    <span>{step.distance.text}</span>
                    {step.duration && (
                      <>
                        <span>•</span>
                        <span>{step.duration.text}</span>
                      </>
                    )}
                  </div>
                </div>

                {/* Maneuver Icon */}
                {step.maneuver && (
                  <div className="flex-shrink-0">
                    <span className="material-symbols-outlined text-slate-400">
                      {getManeuverIcon(step.maneuver)}
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Warnings */}
      {selectedRoute.warnings && selectedRoute.warnings.length > 0 && (
        <div className="mt-4 p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800">
          <div className="flex items-start gap-2">
            <span className="material-symbols-outlined text-yellow-600 dark:text-yellow-400 text-lg">
              warning
            </span>
            <div className="flex-1">
              <p className="text-sm font-semibold text-yellow-900 dark:text-yellow-300 mb-1">
                Warnings
              </p>
              {selectedRoute.warnings.map((warning, index) => (
                <p key={index} className="text-xs text-yellow-800 dark:text-yellow-400">
                  {warning}
                </p>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Helper function to get icon for maneuver type
function getManeuverIcon(maneuver) {
  const icons = {
    'turn-left': 'turn_left',
    'turn-right': 'turn_right',
    'turn-slight-left': 'turn_slight_left',
    'turn-slight-right': 'turn_slight_right',
    'turn-sharp-left': 'turn_sharp_left',
    'turn-sharp-right': 'turn_sharp_right',
    'uturn-left': 'u_turn_left',
    'uturn-right': 'u_turn_right',
    'merge': 'merge',
    'fork-left': 'fork_left',
    'fork-right': 'fork_right',
    'roundabout-left': 'roundabout_left',
    'roundabout-right': 'roundabout_right',
    'straight': 'straight',
    'ramp-left': 'ramp_left',
    'ramp-right': 'ramp_right'
  };

  return icons[maneuver] || 'navigation';
}
