import { useState, useEffect } from "react";
import { MapPin, ChevronDown, Check, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useLocation, POPULAR_CITIES, CITIES_BY_STATE } from "@/hooks/useLocation";
import { useAppSettings } from "@/hooks/useAppSettings";
import BrandingDisplay from "@/components/layout/BrandingDisplay";
import { Link, useLocation as useRouterLocation } from "react-router-dom";
import { browserStorage } from "@/lib/browserStorage";
import { recordPopupEvent } from "@/components/ContentAnalytics";

const AGE_VERIFIED_KEY = "bevory-age-policy-2026-09-20";
const AGE_POLICY_VERSION = "2026-09-20";
const PUBLIC_LEGAL_PATHS = new Set([
  "/terms",
  "/privacy-policy",
  "/cookie-policy",
  "/disclaimer",
  "/responsible-drinking",
  "/intellectual-property",
  "/community-guidelines",
  "/source-disclosure",
  "/grievance-redressal",
  "/contact",
]);

const AgeVerificationModal = () => {
  const [isOpen, setIsOpen] = useState(() => !browserStorage.get(AGE_VERIFIED_KEY));
  const [isVerified, setIsVerified] = useState(() => Boolean(browserStorage.get(AGE_VERIFIED_KEY)));
  const [showCitySelector, setShowCitySelector] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCityName, setSelectedCityName] = useState<string>("Gurgaon");
  const { setCityByName } = useLocation();
  const { ageSettings, loading: settingsLoading } = useAppSettings();
  const { pathname } = useRouterLocation();
  const normalizedPathname = pathname.replace(/\/+$/, "");
  const visible = !settingsLoading && ageSettings.enabled && !isVerified && isOpen && !PUBLIC_LEGAL_PATHS.has(normalizedPathname);

  useEffect(() => {
    if (visible) recordPopupEvent("age_gate_view");
  }, [visible]);

  useEffect(() => {
    if (settingsLoading) return;
    window.bevoryAgeGateDisabled = !ageSettings.enabled;

    // If popup is disabled, mark as verified immediately
    if (!ageSettings.enabled) {
      setIsVerified(true);
      setIsOpen(false);
      queueMicrotask(() => window.dispatchEvent(new Event("bevory:age-verified")));
      return;
    }

    const verified = browserStorage.get(AGE_VERIFIED_KEY);
    if (!verified) {
      setIsOpen(true);
      setSelectedCityName(ageSettings.defaultCity || "Gurgaon");
    } else {
      setIsVerified(true);
    }
  }, [settingsLoading, ageSettings]);

  const handleVerify = async () => {
    recordPopupEvent("age_gate_confirm");
    await setCityByName(selectedCityName);
    browserStorage.set(AGE_VERIFIED_KEY, JSON.stringify({
      confirmedAt: new Date().toISOString(),
      policyVersion: AGE_POLICY_VERSION,
      minimumAge: 25,
    }));
    window.dispatchEvent(new Event("bevory:age-verified"));
    setIsVerified(true);
    setIsOpen(false);
  };

  const handleDecline = () => {
    window.location.href = "https://www.google.com";
  };

  const handleCitySelect = (cityName: string) => {
    setSelectedCityName(cityName);
    setShowCitySelector(false);
  };

  const getFilteredCities = () => {
    if (!searchQuery) return null;
    
    const query = searchQuery.toLowerCase();
    const filtered: string[] = [];
    
    POPULAR_CITIES.forEach(city => {
      if (city.toLowerCase().includes(query) && !filtered.includes(city)) {
        filtered.push(city);
      }
    });
    
    Object.values(CITIES_BY_STATE).forEach(cities => {
      cities.forEach(city => {
        if (city.toLowerCase().includes(query) && !filtered.includes(city)) {
          filtered.push(city);
        }
      });
    });
    
    return filtered;
  };

  if (!visible) return null;

  const filteredCities = getFilteredCities();

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 animate-fade-in"
      style={{ backgroundColor: "hsl(220 20% 15% / 0.95)" }}
    >
          <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="age-verification-title"
          aria-describedby="age-verification-description"
          className="w-full max-w-md rounded-3xl bg-card border border-border text-center shadow-elevated overflow-hidden"
          >
            {!showCitySelector ? (
              <div className="p-8">
                <div className="flex justify-center mb-6">
                  <BrandingDisplay variant="auth" />
                </div>

                <h2 id="age-verification-title" className="text-2xl font-serif font-bold text-foreground mb-2">
                  {ageSettings.title}
                </h2>

                <p id="age-verification-description" className="text-muted-foreground mb-6">
                  {ageSettings.description}
                </p>

                {/* City Selector Button */}
                <button
                  type="button"
                  onClick={() => setShowCitySelector(true)}
                  aria-expanded={showCitySelector}
                  aria-controls="age-city-selector"
                  className="w-full flex items-center justify-between p-4 mb-6 rounded-xl bg-muted/50 border border-border hover:bg-muted transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <MapPin className="w-5 h-5 text-accent" />
                    <div className="text-left">
                      <p className="text-xs text-muted-foreground">Your City</p>
                      <p className="font-medium text-foreground">{selectedCityName}</p>
                    </div>
                  </div>
                  <ChevronDown className="w-5 h-5 text-muted-foreground" />
                </button>

                <div className="flex flex-col gap-3">
                  <Button autoFocus onClick={handleVerify} variant="gold" size="xl" className="w-full">
                    {ageSettings.confirmButtonText}
                  </Button>
                  <Button
                    onClick={handleDecline}
                    variant="ghost"
                    className="w-full py-6 text-muted-foreground hover:text-foreground"
                  >
                    {ageSettings.declineButtonText}
                  </Button>
                </div>

                <p className="mt-6 text-xs text-muted-foreground">
                  {ageSettings.termsText}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  By continuing, you confirm that you are 25+ and meet local law. Read our{" "}
                  <Link to="/terms" className="text-foreground underline underline-offset-2">Terms</Link>
                  {" "}and{" "}
                  <Link to="/privacy-policy" className="text-foreground underline underline-offset-2">Privacy Policy</Link>.
                </p>
              </div>
            ) : (
              <div id="age-city-selector" className="h-[80vh] max-h-[600px] flex flex-col">
                {/* Header */}
                <div className="p-4 border-b border-border">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold">Select Your City</h3>
                    <button 
                      type="button"
                      onClick={() => setShowCitySelector(false)}
                      aria-label="Close city selector"
                      className="min-h-11 min-w-11 text-muted-foreground hover:text-foreground"
                    >
                      ✕
                    </button>
                  </div>
                  
                  {/* Search */}
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      aria-label="Search cities"
                      placeholder="Search city..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>

                {/* Cities List */}
                <ScrollArea className="flex-1">
                  <div className="p-4 space-y-6">
                    {filteredCities ? (
                      <div className="space-y-1">
                        {filteredCities.map((city) => (
                          <button
                            key={city}
                            onClick={() => handleCitySelect(city)}
                            className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-muted transition-colors"
                          >
                            <span className="font-medium">{city}</span>
                            {selectedCityName === city && (
                              <Check className="w-5 h-5 text-accent" />
                            )}
                          </button>
                        ))}
                        {filteredCities.length === 0 && (
                          <p className="text-center text-muted-foreground py-8">
                            No cities found
                          </p>
                        )}
                      </div>
                    ) : (
                      <>
                        {/* Popular Cities */}
                        <div>
                          <h4 className="text-sm font-semibold text-muted-foreground mb-2 px-3">
                            Popular Cities
                          </h4>
                          <div className="grid grid-cols-2 gap-2">
                            {POPULAR_CITIES.map((city) => (
                              <button
                                key={city}
                                onClick={() => handleCitySelect(city)}
                                className={`flex items-center justify-between p-3 rounded-xl transition-colors ${
                                  selectedCityName === city 
                                    ? "bg-accent/20 border border-accent" 
                                    : "bg-muted/50 hover:bg-muted"
                                }`}
                              >
                                <span className="font-medium text-sm">{city}</span>
                                {selectedCityName === city && (
                                  <Check className="w-4 h-4 text-accent" />
                                )}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Cities by State */}
                        {Object.entries(CITIES_BY_STATE).map(([state, cities]) => (
                          <div key={state}>
                            <h4 className="text-sm font-semibold text-muted-foreground mb-2 px-3">
                              {state}
                            </h4>
                            <div className="space-y-1">
                              {cities.map((city) => (
                                <button
                                  key={`${state}-${city}`}
                                  onClick={() => handleCitySelect(city)}
                                  className={`w-full flex items-center justify-between p-3 rounded-xl transition-colors ${
                                    selectedCityName === city 
                                      ? "bg-accent/20 border border-accent" 
                                      : "hover:bg-muted"
                                  }`}
                                >
                                  <span className="font-medium">{city}</span>
                                  {selectedCityName === city && (
                                    <Check className="w-5 h-5 text-accent" />
                                  )}
                                </button>
                              ))}
                            </div>
                          </div>
                        ))}
                      </>
                    )}
                  </div>
                </ScrollArea>

                {/* Confirm Button */}
                <div className="p-4 border-t border-border">
                  <Button 
                    onClick={() => setShowCitySelector(false)}
                    className="w-full"
                    variant="gold"
                  >
                    Confirm: {selectedCityName}
                  </Button>
                </div>
              </div>
            )}
          </div>
    </div>
  );
};

export default AgeVerificationModal;
