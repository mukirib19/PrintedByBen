export const ROLE_PROFILES = [
  {
    key: 'waitstaff',
    matchKeywords: ['waitress', 'waiter', 'server', 'waitstaff', 'bartender'],
    profile: "Attentive and personable individual experienced in providing friendly, efficient customer service in fast-paced food and beverage settings. Skilled at taking orders accurately, handling payments, and working well under pressure as part of a team, with a strong focus on customer satisfaction and a clean, welcoming environment."
  },
  {
    key: 'software_developer',
    matchKeywords: ['software developer', 'software engineer', 'programmer', 'developer', 'engineer'],
    profile: "Detail-oriented software developer with a strong foundation in problem-solving and writing clean, maintainable code. Comfortable working across the development lifecycle, from understanding requirements to testing and deployment, with a genuine interest in learning new tools and technologies to deliver reliable solutions."
  },
  {
    key: 'teacher',
    matchKeywords: ['teacher', 'educator', 'tutor', 'instructor'],
    profile: "Dedicated educator committed to creating a supportive and engaging learning environment for students of varying abilities. Skilled in lesson planning, classroom management, and adapting teaching methods to different learning styles, with a strong commitment to helping students build confidence and achieve their potential."
  },
  {
    key: 'healthcare_support',
    matchKeywords: ['nurse', 'healthcare assistant', 'caregiver', 'care assistant', 'nursing assistant'],
    profile: "Compassionate and reliable healthcare support worker dedicated to providing attentive, dignified care. Experienced in supporting daily living needs, monitoring wellbeing, and working closely with medical staff and families, with a calm and patient approach even in demanding situations."
  },
  {
    key: 'admin_office',
    matchKeywords: ['administrative assistant', 'receptionist', 'office manager', 'admin assistant', 'office administrator'],
    profile: "Organized and efficient administrative professional skilled in managing schedules, correspondence, and day-to-day office operations. Known for strong attention to detail, clear communication, and the ability to multitask effectively while maintaining a professional and welcoming front-office presence."
  },
  {
    key: 'retail',
    matchKeywords: ['retail associate', 'cashier', 'sales assistant', 'shop assistant', 'store assistant'],
    profile: "Friendly and reliable retail professional experienced in customer service, handling transactions accurately, and maintaining well-organized, presentable store displays. Comfortable working in a fast-paced environment and committed to creating a positive shopping experience for every customer."
  },
  {
    key: 'customer_service',
    matchKeywords: ['customer service', 'support agent', 'customer support', 'call center', 'call centre'],
    profile: "Patient and solution-focused customer service professional skilled in resolving inquiries and complaints efficiently while maintaining a positive, professional tone. Strong listener with the ability to stay calm under pressure and turn difficult interactions into positive outcomes."
  },
  {
    key: 'chef_cook',
    matchKeywords: ['chef', 'cook', 'kitchen staff', 'line cook', 'sous chef'],
    profile: "Passionate and hardworking kitchen professional experienced in food preparation, maintaining hygiene and safety standards, and working efficiently as part of a team during busy service periods. Committed to consistency, presentation, and delivering quality food every time."
  },
  {
    key: 'mechanic_technician',
    matchKeywords: ['mechanic', 'technician', 'auto technician', 'vehicle technician'],
    profile: "Practical and detail-focused technician experienced in diagnosing, repairing, and maintaining equipment or vehicles to a high standard. Known for a methodical approach to troubleshooting, strong hands-on skills, and a commitment to safety and quality workmanship."
  },
  {
    key: 'tradesperson',
    matchKeywords: ['electrician', 'plumber', 'tradesperson', 'carpenter', 'builder'],
    profile: "Skilled tradesperson with hands-on experience delivering quality workmanship on time and to specification. Strong understanding of safety standards and best practices, with a reliable, problem-solving approach to on-site challenges and a commitment to customer satisfaction."
  },
  {
    key: 'designer',
    matchKeywords: ['graphic designer', 'ux designer', 'ui designer', 'designer'],
    profile: "Creative and detail-oriented designer experienced in translating ideas into clean, functional visual work. Comfortable balancing aesthetics with usability, collaborating with teams or clients to refine concepts, and adapting style to fit different briefs and audiences."
  },
  {
    key: 'project_manager',
    matchKeywords: ['project manager', 'coordinator', 'program manager', 'programme manager'],
    profile: "Organized and proactive coordinator experienced in planning, tracking progress, and keeping projects on schedule. Strong communicator comfortable liaising between teams and stakeholders, with a practical, solutions-focused approach to resolving issues as they arise."
  },
  {
    key: 'accountant_bookkeeper',
    matchKeywords: ['accountant', 'bookkeeper', 'finance assistant', 'accounts assistant'],
    profile: "Detail-oriented finance professional experienced in maintaining accurate records, processing transactions, and supporting day-to-day financial operations. Known for reliability, discretion with sensitive information, and a methodical approach to reconciling figures and meeting deadlines."
  },
  {
    key: 'driver',
    matchKeywords: ['driver', 'delivery', 'courier', 'chauffeur'],
    profile: "Reliable and safety-conscious driver experienced in timely, professional delivery or transport services. Strong knowledge of local routes, comfortable managing schedules independently, and committed to representing the organization professionally on every journey."
  },
  {
    key: 'cleaner_housekeeper',
    matchKeywords: ['cleaner', 'housekeeper', 'janitor', 'custodian'],
    profile: "Thorough and reliable individual experienced in maintaining clean, safe, and well-presented spaces. Known for working efficiently and independently, following health and safety guidelines, and taking pride in consistently high standards of cleanliness."
  },
  {
    key: 'security',
    matchKeywords: ['security guard', 'security officer'],
    profile: "Vigilant and dependable security professional experienced in monitoring premises, enforcing safety procedures, and responding calmly and appropriately to incidents. Known for a strong sense of responsibility, punctuality, and clear, professional communication with the public and colleagues."
  },
  {
    key: 'marketing',
    matchKeywords: ['marketing executive', 'social media manager', 'marketing assistant', 'digital marketing'],
    profile: "Creative and results-aware marketing professional experienced in planning and executing campaigns across digital and traditional channels. Comfortable with content creation, audience engagement, and adapting messaging to fit brand voice and target audience."
  }
];

export function suggestProfile(role: string): string | null {
  const normalizedRole = role.toLowerCase().trim();
  if (!normalizedRole) return null;

  for (const entry of ROLE_PROFILES) {
    // Check if any keyword matches as a substring within the user's role
    // OR if the user's role is a substring of the keyword
    if (entry.matchKeywords.some(kw => normalizedRole.includes(kw) || kw.includes(normalizedRole))) {
      return entry.profile;
    }
  }

  return null;
}
