import React, { useState, useEffect, useCallback } from 'react';
import { LanguageProvider } from './context/LanguageContext';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { BottomAppBar } from './components/BottomAppBar';
import { ServiceDetailModal } from './components/ServiceDetailModal';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { ServicesPage } from './pages/ServicesPage';
import { HowWeWorkPage } from './pages/HowWeWorkPage';
import { SuppliersPage } from './pages/SuppliersPage';
import { ContactPage } from './pages/ContactPage';
import { QuotePage } from './pages/QuotePage';
import { TrackPage } from './pages/TrackPage';
import { VerifyDocPage } from './pages/VerifyDocPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { ServiceLandingPage } from './pages/ServiceLandingPage';
import { AdminPortal } from './pages/admin/AdminPortal';
import { ServiceItem } from './types';
import { INITIAL_SERVICES } from './data/initialData';
import { parseNavigationParams, buildShareUrl } from './utils/shareUtils';

function AppContent() {
  const initialRoute = typeof window !== 'undefined'
    ? parseNavigationParams(window.location.search)
    : { page: 'home' as const };

  const [currentPage, setCurrentPage] = useState<string>(initialRoute.page);
  const [services, setServices] = useState<ServiceItem[]>(INITIAL_SERVICES);
  const [modalService, setModalService] = useState<ServiceItem | null>(() => {
    if (initialRoute.page === 'services' && initialRoute.serviceId) {
      return INITIAL_SERVICES.find((s) => s.id === initialRoute.serviceId) || null;
    }
    return null;
  });
  const [landingServiceId, setLandingServiceId] = useState<string>(
    initialRoute.page === 'service' && initialRoute.serviceId
      ? initialRoute.serviceId
      : 'solar_energy'
  );
  const [quoteServiceId, setQuoteServiceId] = useState<string | undefined>(
    initialRoute.page === 'quote' ? initialRoute.serviceId : undefined
  );
  const [trackRef, setTrackRef] = useState<string | undefined>(
    initialRoute.page === 'track' ? initialRoute.ref : undefined
  );
  const [verifyDocCode, setVerifyDocCode] = useState<string | undefined>(
    initialRoute.page === 'verify' ? initialRoute.doc : undefined
  );

  useEffect(() => {
    fetch('/api/services')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.services && Array.isArray(data.services)) {
          setServices(data.services);
        }
      })
      .catch((err) => {
        console.warn('Using local services catalog:', err);
      });
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      const parsed = parseNavigationParams(window.location.search);
      setCurrentPage(parsed.page);
      setQuoteServiceId(parsed.page === 'quote' ? parsed.serviceId : undefined);
      setTrackRef(parsed.page === 'track' ? parsed.ref : undefined);
      setVerifyDocCode(parsed.page === 'verify' ? parsed.doc : undefined);
      if (parsed.page === 'service' && parsed.serviceId) {
        setLandingServiceId(parsed.serviceId);
      }
      if (parsed.page === 'services' && parsed.serviceId) {
        const match = services.find((s) => s.id === parsed.serviceId);
        setModalService(match || null);
      } else {
        setModalService(null);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [services]);

  const syncBrowserUrl = useCallback((page: string, extra?: string) => {
    if (typeof window === 'undefined') return;
    const nextUrl = buildShareUrl(
      {
        page,
        service:
          (page === 'quote' || page === 'services' || page === 'service') && extra && extra !== 'custom'
            ? extra
            : undefined,
        ref: page === 'track' && extra ? extra : undefined,
        doc: page === 'verify' && extra ? extra : undefined,
      },
      window.location.href
    );
    try {
      const target = new URL(nextUrl);
      const relative = `${target.pathname}${target.search}`;
      if (`${window.location.pathname}${window.location.search}` !== relative) {
        window.history.pushState({}, '', relative);
      }
    } catch {
      // Ignore history restrictions in sandboxed environments
    }
  }, []);

  const handleNavigate = (page: string, extra?: any) => {
    const extraStr = typeof extra === 'string' ? extra : undefined;

    if (page === 'service') {
      const targetId = extraStr || 'solar_energy';
      setLandingServiceId(targetId);
      setModalService(null);
    } else if (page === 'services' && extraStr) {
      const match = services.find((s) => s.id === extraStr);
      if (match) {
        setModalService(match);
      }
    } else if (page === 'quote') {
      setQuoteServiceId(extraStr && extraStr !== 'custom' ? extraStr : undefined);
    } else if (page === 'track') {
      setTrackRef(extraStr);
    } else if (page === 'verify') {
      setVerifyDocCode(extraStr);
    }

    syncBrowserUrl(page, extraStr);
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenServiceLanding = (srv: ServiceItem) => {
    handleNavigate('service', srv.id);
  };

  const handleInquireFromModal = (serviceId: string) => {
    setQuoteServiceId(serviceId);
    syncBrowserUrl('quote', serviceId);
    setCurrentPage('quote');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeLandingService =
    services.find((s) => s.id === landingServiceId) || services[0] || INITIAL_SERVICES[0];

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9FC] dark:bg-[#101C2C] text-[#08183A] dark:text-slate-100 transition-colors">
      {currentPage !== 'home' && currentPage !== 'admin' && (
        <Navbar currentPage={currentPage} onNavigate={handleNavigate} />
      )}

      <main className="flex-1">
        {currentPage === 'home' && (
          <HomePage
            services={services}
            onNavigate={handleNavigate}
            onOpenServiceModal={handleOpenServiceLanding}
          />
        )}

        {currentPage === 'about' && <AboutPage onNavigate={handleNavigate} />}

        {currentPage === 'services' && (
          <ServicesPage
            services={services}
            onNavigate={handleNavigate}
            onOpenServiceModal={handleOpenServiceLanding}
          />
        )}

        {currentPage === 'service' && activeLandingService && (
          <ServiceLandingPage
            service={activeLandingService}
            allServices={services}
            onNavigate={handleNavigate}
          />
        )}

        {currentPage === 'workflow' && <HowWeWorkPage onNavigate={handleNavigate} />}

        {currentPage === 'suppliers' && <SuppliersPage onNavigate={handleNavigate} />}

        {currentPage === 'contact' && <ContactPage />}

        {currentPage === 'quote' && (
          <QuotePage
            services={services}
            preselectedServiceId={quoteServiceId}
            onNavigate={handleNavigate}
          />
        )}

        {currentPage === 'track' && (
          <TrackPage initialReference={trackRef} onNavigate={handleNavigate} />
        )}

        {currentPage === 'verify' && (
          <VerifyDocPage initialDoc={verifyDocCode} onNavigate={handleNavigate} />
        )}

        {currentPage === 'privacy' && <PrivacyPage />}

        {currentPage === 'admin' && (
          <AdminPortal
            onNavigateHome={() => handleNavigate('home')}
            onServicesUpdated={setServices}
          />
        )}
      </main>

      {currentPage !== 'admin' && currentPage !== 'home' && <Footer onNavigate={handleNavigate} />}

      {/* Fixed Bottom App Action Bar on Public Views */}
      {currentPage !== 'admin' && (
        <BottomAppBar currentPage={currentPage} onNavigate={handleNavigate} />
      )}

      {modalService && (
        <ServiceDetailModal
          service={modalService}
          onClose={() => setModalService(null)}
          onInquire={handleInquireFromModal}
          onOpenLanding={(id) => {
            setModalService(null);
            handleNavigate('service', id);
          }}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
          <AppContent />
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
