// Home en ingles: /en
//
// Espejo de la portada en espanol. Se sirve como pagina estatica propia, con
// su canonical y sus alternates hreflang, y el middleware manda aqui a quien no
// llega con idioma espanol. El espanol sigue siendo la version canonica del
// sitio: no se ha movido ninguna URL existente.
import type { Metadata } from 'next';
import { Suspense } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { FaBrain, FaCode, FaCube } from 'react-icons/fa';
import { AnimatedSection } from '@/components/animated-section';
import { ProjectCard } from '@/components/project-card';
import { BlogPostPreview } from '@/components/blog-post-preview';
import { ProjectCardSkeleton } from '@/components/project-card-skeleton';
import { BlogPostPreviewSkeleton } from '@/components/blog-post-preview-skeleton';
import Hero3DLoader from '@/components/home/hero-3d-loader';
import HeroBackdrop from '@/components/home/hero-backdrop';
import { LanguageSwitch } from '@/components/layout/language-switch';
import type { Project, HomePageBlogPost } from '@/types';
import { API_V1_URL } from '@/lib/api-client';
import { getProcessedLinkedInPosts, adaptLinkedInPostForHomePage } from '@/lib/linkedin-posts-data';

export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'Iván In Tech | AI Engineer',
  description:
    'AI engineer building the intersection of machine learning, modern web development and what comes next. Full-stack work: Next.js, FastAPI, Postgres.',
  alternates: {
    canonical: 'https://ivanintech.com/en',
    languages: {
      es: 'https://ivanintech.com',
      en: 'https://ivanintech.com/en',
      'x-default': 'https://ivanintech.com',
    },
    types: {
      'application/rss+xml': 'https://ivanintech.com/feed.xml',
    },
  },
  openGraph: {
    title: 'Iván In Tech | AI Engineer',
    description:
      'AI engineer building at the intersection of machine learning and modern web development.',
    url: 'https://ivanintech.com/en',
    siteName: 'Iván In Tech',
    type: 'website',
    locale: 'en_GB',
  },
};

async function getHomepageProjects(): Promise<Project[]> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);
    let res: Response;
    try {
      res = await fetch(`${API_V1_URL}/projects`, {
        next: { revalidate: 3600 },
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeoutId);
    }
    if (!res.ok) throw new Error(`backend ${res.status}`);
    const projects = await res.json();
    return projects.filter((p: Project) => p.videoUrl || p.is_featured).slice(0, 2);
  } catch (error) {
    console.error('getHomepageProjects (en) degraded:', (error as Error)?.message);
    return [];
  }
}

async function getHomepageBlogPosts(): Promise<HomePageBlogPost[]> {
  return getProcessedLinkedInPosts().slice(0, 3).map(adaptLinkedInPostForHomePage);
}

async function FeaturedProjectsList() {
  const projects = await getHomepageProjects();
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
      {projects.map((project, index) => (
        <AnimatedSection key={project.id} delay={index * 0.1}>
          <ProjectCard project={project} />
        </AnimatedSection>
      ))}
    </div>
  );
}

async function LatestBlogPostsList() {
  const posts = await getHomepageBlogPosts();
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
      {posts.map((post, index) => (
        <AnimatedSection key={post.id || index} delay={index * 0.1}>
          <BlogPostPreview
            post={post}
            isLinkedInEmbed={true}
            linkedInUrl={post.linkedInUrl}
            embedCode={post.embedCode}
          />
        </AnimatedSection>
      ))}
    </div>
  );
}

const SectionTitle = ({ children }: { children: React.ReactNode }) => (
  <h2 className="text-3xl md:text-4xl font-semibold text-center mb-12">{children}</h2>
);

const facts = [
  {
    id: 'f1',
    label: 'Experience',
    value: '5 years',
    detail: 'AI/ML at IMMERSIA: from prototype to production.',
  },
  {
    id: 'f2',
    label: 'This site',
    value: 'Full-stack',
    detail: 'Next.js 15 + FastAPI + Postgres. Own backend, ~9,000 lines.',
  },
  {
    id: 'f3',
    label: 'AI pipeline',
    value: '$0.0001',
    detail: 'Cost per news item: scraping + LLM writing.',
  },
  {
    id: 'f4',
    label: 'Education',
    value: 'MSc AI',
    detail: 'Applied AI and data analysis.',
  },
];

export default function HomePageEn() {
  return (
    <main className="flex flex-col items-center">
      {/* Mantiene el atributo lang coherente con el contenido. */}
      <script
        dangerouslySetInnerHTML={{ __html: "document.documentElement.lang='en'" }}
      />

      <section className="relative isolate w-full flex items-center justify-center min-h-[calc(100vh-80px)] py-20 md:py-32 lg:py-40 overflow-hidden bg-gradient-to-br from-primary/5 via-background to-background dark:from-primary/10">
        <HeroBackdrop />
        <Hero3DLoader />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(ellipse_at_center,var(--background)_0%,transparent_70%)] dark:bg-[radial-gradient(ellipse_at_center,var(--background)_0%,transparent_65%)]"
        />
        <div className="container relative z-10 mx-auto px-4 text-center">
          <h1 className="text-5xl md:text-7xl font-bold mb-6 text-foreground animate-fade-in-up">
            Iván In Tech
          </h1>
          <p className="text-xl md:text-2xl text-muted-foreground mb-10 max-w-3xl mx-auto animate-fade-in-up animation-delay-200">
            AI engineer working where machine learning meets modern web development —
            and what comes after.
          </p>
          <div className="flex flex-col sm:flex-row justify-center items-center space-y-4 sm:space-y-0 sm:space-x-4 animate-fade-in-up animation-delay-400">
            <Link
              href="/sobre-mi"
              className="inline-block bg-primary text-primary-foreground hover:bg-primary/90 px-8 py-3 rounded-md text-lg font-medium transition-all duration-300 transform hover:scale-105 hover:-translate-y-1 hover:brightness-110 shadow-lg hover:shadow-primary/30 w-full sm:w-auto"
            >
              About me
            </Link>
            <Link
              href="/portfolio"
              className="inline-block bg-muted text-muted-foreground hover:bg-border hover:text-foreground dark:hover:bg-muted/80 px-8 py-3 rounded-md text-lg font-medium transition-all duration-300 transform hover:scale-105 hover:-translate-y-1 w-full sm:w-auto"
            >
              See projects
            </Link>
          </div>
          <div className="mt-8 flex flex-col items-center gap-4">
            <LanguageSwitch actual="en" />
            <Link
              href="/en/noticias"
              className="text-sm text-muted-foreground hover:text-primary transition-colors"
            >
              AI &amp; Tech news →
            </Link>
          </div>
        </div>
      </section>

      <AnimatedSection className="w-full py-16 md:py-24 bg-muted/30 dark:bg-muted/5">
        <div className="container mx-auto px-4">
          <SectionTitle>Featured projects</SectionTitle>
          <Suspense
            fallback={
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <ProjectCardSkeleton />
                <ProjectCardSkeleton />
              </div>
            }
          >
            <FeaturedProjectsList />
          </Suspense>
          <div className="text-center mt-12">
            <Link href="/portfolio" className="text-primary hover:underline font-medium">
              All projects →
            </Link>
          </div>
        </div>
      </AnimatedSection>

      <AnimatedSection className="w-full py-16 md:py-24">
        <div className="container mx-auto px-4">
          <SectionTitle>Focus areas</SectionTitle>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
            <div className="border border-border rounded-lg p-6 bg-background shadow-sm">
              <FaBrain className="w-10 h-10 text-primary mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">Artificial intelligence</h3>
              <p className="text-muted-foreground text-sm">
                From predictive models and NLP to <strong className="font-medium text-foreground/80 dark:text-gray-300">generative AI</strong> (LangChain, LLMs) in production.
              </p>
            </div>
            <div className="border border-border rounded-lg p-6 bg-background shadow-sm">
              <FaCode className="w-10 h-10 text-primary mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">Modern web development</h3>
              <p className="text-muted-foreground text-sm">
                Robust, scalable full-stack apps with <strong className="font-medium text-foreground/80 dark:text-gray-300">FastAPI, Next.js, React</strong> and TypeScript.
              </p>
            </div>
            <div className="border border-border rounded-lg p-6 bg-background shadow-sm">
              <FaCube className="w-10 h-10 text-primary mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">Data and digital twins</h3>
              <p className="text-muted-foreground text-sm">
                Hands-on with <strong className="font-medium text-foreground/80 dark:text-gray-300">data analytics, KPIs</strong> and the potential of <strong className="font-medium text-foreground/80 dark:text-gray-300">digital twins</strong>.
              </p>
            </div>
          </div>
        </div>
      </AnimatedSection>

      <AnimatedSection className="w-full py-16 md:py-24 bg-muted/30 dark:bg-muted/5">
        <div className="container mx-auto px-4">
          <SectionTitle>From the blog (LinkedIn activity)</SectionTitle>
          <Suspense
            fallback={
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <BlogPostPreviewSkeleton />
                <BlogPostPreviewSkeleton />
                <BlogPostPreviewSkeleton />
              </div>
            }
          >
            <LatestBlogPostsList />
          </Suspense>
          <div className="text-center mt-12">
            <Link href="/blog" className="text-primary hover:underline font-medium">
              All LinkedIn activity →
            </Link>
          </div>
        </div>
      </AnimatedSection>

      <AnimatedSection className="w-full py-16 md:py-24">
        <div className="container mx-auto px-4">
          <SectionTitle>Facts, not promises</SectionTitle>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 max-w-5xl mx-auto">
            {facts.map((fact, index) => (
              <AnimatedSection
                key={fact.id}
                delay={index * 0.1}
                className="border border-border rounded-lg p-6 bg-muted/50 dark:bg-muted/10 shadow-sm flex flex-col items-center text-center"
              >
                <span className="text-xs uppercase tracking-widest text-muted-foreground mb-2">
                  {fact.label}
                </span>
                <p className="text-2xl md:text-3xl font-semibold text-primary mb-3">{fact.value}</p>
                <p className="text-sm text-muted-foreground">{fact.detail}</p>
              </AnimatedSection>
            ))}
          </div>
        </div>
      </AnimatedSection>

      <AnimatedSection className="w-full relative py-32 md:py-48 overflow-hidden">
        <Image
          src="/img/ivan-thinking-near-the-sea.jpg"
          fill
          style={{ objectFit: 'cover' }}
          alt="Iván thinking near the sea"
          className="absolute inset-0 z-0 filter brightness-50 dark:brightness-40 object-cover object-top"
          priority
        />
        <div className="container mx-auto px-4 relative z-10 text-center text-white">
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-semibold mb-6">
            Technology is a tool; the real odyssey is how we use it to explore the unknown.
          </h2>
          <p className="text-lg text-gray-300">— Iván In Tech (inspired by nature and the dystopian)</p>
        </div>
      </AnimatedSection>

      <AnimatedSection className="w-full py-20 md:py-32 text-center">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl md:text-4xl font-semibold mb-6">Ready to collaborate or connect?</h2>
          <p className="text-lg text-muted-foreground mb-8 max-w-xl mx-auto">
            Let&apos;s talk about your next project or idea.
          </p>
          <Link
            href="/contacto"
            className="inline-block bg-primary text-primary-foreground hover:bg-primary/90 px-8 py-3 rounded-md text-lg font-medium transition-all duration-300 transform hover:scale-105 hover:-translate-y-1 hover:brightness-110 shadow-lg hover:shadow-primary/30"
          >
            Get in touch
          </Link>
        </div>
      </AnimatedSection>
    </main>
  );
}
