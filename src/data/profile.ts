export interface TechStackCategory {
  category: string;
  items: string[];
}

export interface Profile {
  name: string;
  handle: string;
  role: string;
  headline: string;
  intro: string;
  aboutText: string;
  location: string;
  availability: string;
  email: string;
  linkedinUrl: string;
  githubUrl: string;
  links: {
    github: string;
    linkedin: string;
    resume: string;
  };
  techStack: TechStackCategory[];
}

export const profile: Profile = {
  name: 'Abhishek Kumar',
  handle: 'owem11',
  role: 'Software & AI Developer',
  headline: 'Code. Plug in. Run.',
  intro:
    'I build full-stack web applications, computer-vision pipelines, and interactive graphics systems. Each project below runs as a self-contained hardware cartridge right in your browser.',
  aboutText:
    "I'm a Computer Science & Engineering developer building full-stack web apps, Android apps, desktop utilities, and applied AI systems — taking projects from clean architecture and model pipelines to fast, polished interfaces.",
  location: 'India',
  availability: 'Open to full-time roles & collaborations',
  email: 'abhishek29112003@gmail.com',
  linkedinUrl: 'https://www.linkedin.com/in/abhishek29112003/',
  githubUrl: 'https://github.com/owem11',
  links: {
    github: 'https://github.com/owem11',
    linkedin: 'https://www.linkedin.com/in/abhishek29112003/',
    resume: '#contact',
  },
  techStack: [
    {
      category: 'Languages',
      items: ['Python', 'JavaScript', 'TypeScript', 'SQL', 'Kotlin'],
    },
    {
      category: 'Frontend',
      items: ['React.js', 'Next.js', 'Tailwind CSS', 'HTML5', 'CSS3', 'Three.js'],
    },
    {
      category: 'Backend & Data',
      items: [
        'Node.js',
        'Express.js',
        'REST APIs',
        'PostgreSQL',
        'MySQL',
        'MongoDB',
        'Supabase',
        'Firebase (FCM)',
      ],
    },
    {
      category: 'AI / ML',
      items: [
        'PyTorch',
        'CNNs',
        'LSTMs',
        'ResNet',
        'XceptionNet',
        'Computer Vision',
        'Audio Signal Processing',
      ],
    },
    {
      category: 'Cloud & DevOps',
      items: [
        'Docker',
        'Kubernetes',
        'AWS EC2',
        'Ubuntu VPS',
        'Nginx',
        'Vercel',
        'GitHub Actions',
      ],
    },
  ],
};
