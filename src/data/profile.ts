export interface Profile {
  name: string;
  handle: string;
  role: string;
  headline: string;
  intro: string;
  location: string;
  availability: string;
  email: string;
  links: {
    github: string;
    linkedin: string;
    resume: string;
  };
}

export const profile: Profile = {
  name: 'Abhishek Kumar',
  handle: 'owem11',
  role: 'Software & AI Developer',
  headline: 'Code. Plug in. Run.',
  intro:
    'I build full-stack web applications, computer-vision pipelines, and interactive graphics systems. Each project below runs as a self-contained hardware cartridge right in your browser.',
  location: 'India',
  availability: 'Open to full-time roles & collaborations',
  email: 'abhishek.owem11@example.com',
  links: {
    github: 'https://github.com/owem11',
    linkedin: 'https://linkedin.com/in/owem11',
    resume: '#contact',
  },
};
