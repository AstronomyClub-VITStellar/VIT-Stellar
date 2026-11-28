import React, { Suspense } from 'react';
import { BrowserRouter } from 'react-router-dom';

import '@/styles/main.css';

import { scrollToSelector } from '@/lib/scrollToSection';
import Header from '@/components/layout/Header';
import StarField from '@/components/layout/StarField';
import DeadlinesProvider from '@/context/DeadlinesProvider';
import FeaturesProvider from '@/context/FeaturesProvider';

import HeroSection from '@/features/Hero';

// Code-split sections
const AboutSection = React.lazy(() => import('@/features/About'));
const TeamSection = React.lazy(() => import('@/features/Team'));
const MerchandiseSection = React.lazy(() => import('@/features/Merchandise'));
const FestSection = React.lazy(() => import('@/features/Fest'));
const RecruitmentsSection = React.lazy(() => import('@/features/Recruitments'));
const BoardApplication = React.lazy(() => import('@/features/BoardApplication'));
const EventsSection = React.lazy(() => import('@/features/Events'));
const ProjectsSection = React.lazy(() => import('@/features/Projects'));
const PublicationsSection = React.lazy(() => import('@/features/Publications'));
const BlogsSection = React.lazy(() => import('@/features/Blogs'));
const PartnersSection = React.lazy(() => import('@/features/Partners'));
const GallerySection = React.lazy(() => import('@/features/Gallery'));
const ContactUsSection = React.lazy(() => import('@/components/layout/ContactUs'));

export default function App() {
  const scrollToSection = (selector: string) => scrollToSelector(selector);

  return (
    <FeaturesProvider>
      <DeadlinesProvider>
        <BrowserRouter>
          <div className="tg-landing">
            <StarField />
            <div className="tg-content">
              <Header onScrollToSection={scrollToSection} />
              <HeroSection />
              <Suspense fallback={null}>
                <AboutSection />
                <TeamSection />
                <MerchandiseSection />
                <FestSection />
                <RecruitmentsSection />
                {/* <BoardApplication /> */}
                <EventsSection />
                {/* <ProjectsSection /> */}
                <PublicationsSection />
                <BlogsSection />
                <PartnersSection />
                <GallerySection />
                <ContactUsSection />
              </Suspense>
            </div>
          </div>
        </BrowserRouter>
      </DeadlinesProvider>
    </FeaturesProvider>
  );
}