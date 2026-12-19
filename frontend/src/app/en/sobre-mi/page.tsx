// About en ingles: /en/sobre-mi
//
// Espejo de /sobre-mi con los mismos componentes (AnimatedSection,
// PersonalCarousel, SkillCard). Traduccion natural, no literal: misma
// trayectoria, mismos datos, ninguno anadido.
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { AnimatedSection } from '@/components/animated-section';
import { FaBrain, FaCode, FaCube, FaChartLine, FaRobot, FaBolt } from 'react-icons/fa';
import { PersonalCarousel } from '@/components/personal-carousel';
import { LanguageSwitch } from '@/components/layout/language-switch';

export const metadata: Metadata = {
  title: 'About me',
  description:
    'Iván In Tech: AI engineer (MSc in AI, UNIR) and computer engineer (University of León) based in San Sebastián. Generative AI, data analytics and digital twins.',
  alternates: {
    canonical: 'https://ivanintech.com/en/sobre-mi',
    languages: {
      es: 'https://ivanintech.com/sobre-mi',
      en: 'https://ivanintech.com/en/sobre-mi',
      'x-default': 'https://ivanintech.com/sobre-mi',
    },
  },
  openGraph: {
    title: 'About me | Iván In Tech',
    description:
      'AI engineer and computer engineer based in San Sebastián, building with generative AI, data and digital twins.',
    url: 'https://ivanintech.com/en/sobre-mi',
    siteName: 'Iván In Tech',
    type: 'profile',
    locale: 'en_GB',
  },
};

const SkillCard = ({
  icon: Icon,
  title,
  description,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
}) => (
  <div className="border border-border rounded-lg p-6 bg-background shadow-sm text-center">
    <Icon className="w-8 h-8 text-primary mx-auto mb-4" />
    <h3 className="font-semibold mb-2">{title}</h3>
    <p className="text-xs text-muted-foreground">{description}</p>
  </div>
);

export default function SobreMiPageEn() {
  return (
    <div className="container mx-auto px-4 py-16 md:py-24 space-y-24 md:space-y-32">
      {/* Mantiene el atributo lang coherente con el contenido, igual que /en. */}
      <script
        dangerouslySetInnerHTML={{ __html: "document.documentElement.lang='en'" }}
      />

      {/* Bio + portrait */}
      <AnimatedSection>
        <div className="flex justify-end mb-4">
          <LanguageSwitch actual="en" rutaEs="/sobre-mi" rutaEn="/en/sobre-mi" />
        </div>
        <h1 className="text-center mb-16">About Iván In Tech</h1>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12 md:gap-16 items-center">
          <div className="md:col-span-1 flex justify-center">
            <Image
              src="/img/ivan-profile.webp"
              alt="Profile photo of Iván In Tech"
              width={320}
              height={320}
              className="rounded-full object-cover shadow-lg aspect-square border-4 border"
              priority
            />
          </div>
          <div className="md:col-span-2">
            <h2 className="mb-6">AI engineer and technology explorer</h2>
            <div className="space-y-5 text-base md:text-lg text-muted-foreground dark:text-muted-foreground leading-relaxed">
              <p>
                Hi! I&apos;m Iván, an AI engineer (MSc in Artificial Intelligence, UNIR) and
                computer engineer (University of León), and I love exploring technology from
                San Sebastián. My world revolves around AI, product management and 3D
                development, always with an eye on building the future.
              </p>
              <p>
                Right now I focus on building applications with{' '}
                <strong className="text-foreground dark:text-gray-200">generative AI</strong>{' '}
                that solve real problems for users and small businesses. Projects like my book
                recommender (embeddings, FAISS and LangChain) or the stroke predictor (neural
                networks with Scikit-learn) come from that drive to{' '}
                <strong className="text-foreground dark:text-gray-200">
                  produce tangible impact
                </strong>
                . I&apos;m an{' '}
                <strong className="text-foreground dark:text-gray-200">automation</strong>{' '}
                enthusiast and I enjoy sharing what I know: I give talks on AI for all kinds of
                audiences and teach people how to{' '}
                <strong className="text-foreground dark:text-gray-200">write better prompts</strong>{' '}
                to get better results.
              </p>
              <p>
                To me every project is an odyssey. I love diving into complexity, finding
                patterns and building innovative solutions — whether in AI, in{' '}
                <strong className="text-foreground dark:text-gray-200">
                  data analytics and KPIs
                </strong>{' '}
                or exploring the world of{' '}
                <strong className="text-foreground dark:text-gray-200">digital twins</strong>.
              </p>
            </div>
            <div className="mt-8 flex flex-col sm:flex-row gap-4">
              <Link
                href="/en/portfolio"
                className="inline-block text-center bg-primary text-primary-foreground hover:bg-primary/90 px-6 py-2.5 rounded-md text-base font-medium transition-all duration-300 transform hover:scale-105 shadow hover:shadow-primary/30 w-full sm:w-auto"
              >
                See my projects
              </Link>
              <Link
                href="/contacto"
                className="inline-block text-center bg-muted text-muted-foreground hover:bg-border px-6 py-2.5 rounded-md text-base font-medium transition-all duration-300 transform hover:scale-105 w-full sm:w-auto"
              >
                Get in touch
              </Link>
            </div>
          </div>
        </div>
      </AnimatedSection>

      {/* Approach */}
      <AnimatedSection>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 md:gap-16 items-center">
          <div className="order-2 md:order-1">
            <h2 className="mb-6">My approach: from idea to reality</h2>
            <div className="space-y-4 text-muted-foreground dark:text-muted-foreground">
              <p>
                I turn abstract concepts into tangible solutions. My process combines rigorous
                analysis, fast experimentation and a constant focus on the finished product.
              </p>
              <p>
                I believe in quick iteration, steady feedback and the pursuit of technical
                excellence without losing sight of real impact. Every challenge is a chance to
                innovate and push past the limits we take for granted.
              </p>
            </div>
          </div>
          <div className="order-1 md:order-2 flex justify-center md:justify-end">
            <Image
              src="/img/ivan-pitching.webp"
              alt="Iván In Tech pitching an idea"
              width={500}
              height={350}
              className="rounded-lg object-cover shadow-xl border border-border"
            />
          </div>
        </div>
      </AnimatedSection>

      {/* Skills */}
      <AnimatedSection>
        <h2 className="text-center mb-12">Skills and technologies</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 md:gap-8 max-w-4xl mx-auto">
          <SkillCard
            icon={FaBrain}
            title="AI and Machine Learning"
            description="GenAI, LangChain, Scikit-learn, Pandas, TensorFlow, NLP, predictive models"
          />
          <SkillCard
            icon={FaCode}
            title="Web development"
            description="FastAPI, Next.js, React, Python, TypeScript, backend and frontend"
          />
          <SkillCard
            icon={FaChartLine}
            title="Data and analytics"
            description="Data analysis, KPIs, visualisation, digital twins"
          />
          <SkillCard
            icon={FaCube}
            title="3D development"
            description="Interactive visualisation, immersive experiences"
          />
          <SkillCard
            icon={FaRobot}
            title="Generative AI"
            description="Practical applications, problem solving"
          />
          <SkillCard
            icon={FaBolt}
            title="Automation"
            description="Process optimisation, efficiency"
          />
        </div>
      </AnimatedSection>

      {/* Personal gallery */}
      <AnimatedSection>
        <h2 className="text-center mb-12">A personal glimpse</h2>
        <div className="max-w-3xl mx-auto">
          <PersonalCarousel />
        </div>
        <p className="text-center mt-6 text-sm text-muted-foreground">
          A few moments beyond code and algorithms.
        </p>
      </AnimatedSection>
    </div>
  );
}
