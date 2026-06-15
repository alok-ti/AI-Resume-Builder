import { GoogleGenerativeAI } from '@google/generative-ai';
import {
  buildCacheKey,
  getCache,
  setCache
} from './aiCareerCoachCache';
import {
  buildCareerRoadmapPrompt,
  buildSkillGapPrompt,
  buildLearningRecommendationsPrompt,
  buildWeeklyGoalsPrompt,
  buildActionPlanPrompt,
  buildInterviewPrompt,
  buildStarAnswersPrompt,
  buildSalaryPrompt,
  buildTransitionPrompt
} from './aiCareerCoachPrompts';
import { safeParseGeminiResponse } from './aiCareerCoachParser';
import {
  scoreClamping,
  confidenceNormalization,
  removeDuplicateStrings
} from './aiCareerCoachUtils';

const apiKey = process.env.GEMINI_API_KEY || '';
const genAI = new GoogleGenerativeAI(apiKey);

import {
  CareerRoadmapStage,
  CareerRoadmap,
  SkillGapItem,
  SkillGap,
  LearningRecommendation,
  WeeklyGoalItem,
  WeeklyGoal,
  ActionPlan,
  InterviewPrep,
  StarAnswer,
  SalaryGuidance,
  CareerTransition,
  AIResponse,
  CareerAnalyticsEvent
} from '@/types/aiCareerCoach';

// ─── TELEMETRY HOOKS ─────────────────────────────────────────────────────────

export function trackCareerAnalytics(event: CareerAnalyticsEvent, payload: any = {}): void {
  if (typeof window !== 'undefined') {
    const customEvent = new CustomEvent('career_coaching_analytics', {
      detail: { event, payload, timestamp: Date.now() }
    });
    window.dispatchEvent(customEvent);
  }
  console.log(`[Analytics] event: ${event}`, payload);
}

// ─── BASE RUNNER FUNCTION WITH RETRY, CACHE & ABORTSIGNAL ───────────────────

async function runGeminiRequest<T>(
  type: string,
  prompt: string,
  fallback: T,
  args: Record<string, any>,
  options?: { signal?: AbortSignal }
): Promise<AIResponse<T> & T> {
  const signal = options?.signal;
  const cacheKey = buildCacheKey(type, args);

  // 1. Check cache hits
  const cachedData = getCache<T>(cacheKey);
  if (cachedData) {
    const response: AIResponse<T> = {
      success: true,
      data: cachedData,
      source: 'cache',
      generatedAt: new Date().toISOString(),
      schemaVersion: '1.0'
    };
    return {
      ...response,
      ...cachedData
    };
  }

  // 2. Check API Key
  if (!apiKey) {
    console.warn(`GEMINI_API_KEY is not configured. Falling back to mock data for: ${type}`);
    const response: AIResponse<T> = {
      success: true,
      data: fallback,
      source: 'mock',
      generatedAt: new Date().toISOString(),
      schemaVersion: '1.0'
    };
    return {
      ...response,
      ...fallback
    };
  }

  // 3. Retry Loop with Exponential Backoff
  let attempt = 0;
  const maxRetries = 2;
  let delay = 1000;

  while (attempt <= maxRetries) {
    if (signal?.aborted) {
      const err = new Error('Request aborted');
      err.name = 'AbortError';
      throw err;
    }

    try {
      const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
      const apiCall = model.generateContent(prompt);

      const abortPromise = new Promise<never>((_, reject) => {
        if (signal) {
          if (signal.aborted) {
            const err = new Error('Request aborted');
            err.name = 'AbortError';
            reject(err);
          }
          signal.addEventListener('abort', () => {
            const err = new Error('Request aborted');
            err.name = 'AbortError';
            reject(err);
          });
        }
      });

      const result = await Promise.race([apiCall, abortPromise]);
      const outputText = result.response.text().trim();
      const parsed = safeParseGeminiResponse<T>(outputText, fallback);

      // Cache successful response
      setCache(cacheKey, parsed);

      const response: AIResponse<T> = {
        success: true,
        data: parsed,
        source: 'gemini',
        generatedAt: new Date().toISOString(),
        schemaVersion: '1.0'
      };
      return {
        ...response,
        ...parsed
      };
    } catch (err: any) {
      if (err.name === 'AbortError') {
        throw err;
      }

      attempt++;
      console.warn(`Gemini call failed (attempt ${attempt}/${maxRetries + 1}):`, err);

      if (attempt > maxRetries) {
        const response: AIResponse<T> = {
          success: false,
          data: fallback,
          error: err.message || 'Gemini API call failed after multiple retries.',
          source: 'mock',
          generatedAt: new Date().toISOString(),
          schemaVersion: '1.0'
        };
        return {
          ...response,
          ...fallback
        };
      }

      await new Promise(resolve => setTimeout(resolve, delay));
      delay *= 2;
    }
  }

  const response: AIResponse<T> = {
    success: false,
    data: fallback,
    error: 'Unknown request error occurred.',
    source: 'mock',
    generatedAt: new Date().toISOString(),
    schemaVersion: '1.0'
  };
  return {
    ...response,
    ...fallback
  };
}

// ─── CORE EXPORTED FUNCTIONS ────────────────────────────────────────────────

export async function generateCareerRoadmap(
  resumeData: any,
  targetRole: string,
  options?: { signal?: AbortSignal }
): Promise<AIResponse<CareerRoadmap> & CareerRoadmap> {
  const fallback: CareerRoadmap = {
    currentStage: {
      title: 'Mid-Level Software Engineer',
      description: 'Competent engineer with hands-on development experience in modern technologies. Lacks some higher-level cloud infrastructure and system architectural design ownership.',
      tasks: ['Solidify core database query optimization and API backend patterns.']
    },
    nextStage: {
      title: 'Senior Software Engineer Milestone',
      description: 'Taking ownership of deployment pipelines, system performance, and cloud resource sizing.',
      tasks: [
        'Complete AWS Solutions Architect Associate certification.',
        'Conduct system design reviews for distributed data pipelines.',
        'Optimize memory footprints and runtime latencies for backend modules.'
      ]
    },
    longTermGoal: {
      title: targetRole || 'Staff Software Engineer',
      description: 'Full strategic ownership of platform scalability, microservices architecture, and technical mentoring of junior engineers.',
      strategy: 'Focus on leading cross-functional migration projects and demonstrating technical roadmap foresight.'
    }
  };

  const prompt = buildCareerRoadmapPrompt(resumeData, targetRole);
  const result = await runGeminiRequest<CareerRoadmap>('roadmap', prompt, fallback, { targetRole }, options);
  trackCareerAnalytics('career_roadmap_generated', { targetRole, source: result.source });
  return result;
}

export async function analyzeSkillGap(
  resumeData: any,
  jobDescription: string,
  targetRole: string,
  options?: { signal?: AbortSignal }
): Promise<AIResponse<SkillGap> & SkillGap> {
  const fallback: SkillGap = {
    score: 68,
    gaps: [
      {
        skill: 'System Design & Architecture',
        category: 'technical',
        type: 'missing',
        whyItMatters: 'Target role requires designing scalable distributed microservices, whereas current resume focuses primarily on single-tier application development.',
        expectedImpact: 'high',
        whereToLearn: 'Pragmatic System Design Course or Designing Data-Intensive Applications by Martin Kleppmann.'
      },
      {
        skill: 'Cloud Infrastructure (AWS/Terraform)',
        category: 'technical',
        type: 'high-demand',
        whyItMatters: 'Job description highlights deployment ownership and cloud-native deployment structures.',
        expectedImpact: 'high',
        whereToLearn: 'AWS Certified Solutions Architect program on Coursera/Udemy.'
      },
      {
        skill: 'Distributed Caching (Redis/Memcached)',
        category: 'technical',
        type: 'emerging',
        whyItMatters: 'Required to solve latency challenges and scale session management at high loads.',
        expectedImpact: 'medium',
        whereToLearn: 'Redis University official developer courses.'
      },
      {
        skill: 'Cross-functional Team Mentorship',
        category: 'soft',
        type: 'high-demand',
        whyItMatters: 'Target title implies leadership. Essential for scaling engineering practices across the organization.',
        expectedImpact: 'medium',
        whereToLearn: 'The Staff Engineer\'s Path book and leadership coaching workshops.'
      }
    ]
  };

  const prompt = buildSkillGapPrompt(resumeData, jobDescription, targetRole);
  const result = await runGeminiRequest<SkillGap>('skill-gap', prompt, fallback, { targetRole, jobDescription }, options);
  
  const score = scoreClamping(result.score ?? 0);
  const finalResult = {
    ...result,
    score,
    data: result.data ? { ...result.data, score } : undefined
  };
  
  trackCareerAnalytics('career_skill_gap_generated', { targetRole, source: finalResult.source });
  return finalResult;
}

export async function generateLearningRecommendations(
  resumeData: any,
  targetRole: string,
  options?: { signal?: AbortSignal }
): Promise<AIResponse<LearningRecommendation> & LearningRecommendation> {
  const fallback: LearningRecommendation = {
    levels: [
      {
        level: 'Beginner',
        resources: [
          {
            title: 'Modern Javascript Foundations',
            type: 'Course',
            description: 'Master closures, event loop, and modular Javascript core paradigms.',
            platformOrResource: 'freeCodeCamp / MDN Web Docs'
          },
          {
            title: 'Git Version Control basics',
            type: 'Technology',
            description: 'Learn branching strategies, stash, merge conflicts, and commit messages conventions.',
            platformOrResource: 'GitHub Learning Lab'
          }
        ]
      },
      {
        level: 'Intermediate',
        resources: [
          {
            title: 'AWS Certified Solutions Architect Associate',
            type: 'Certification',
            description: 'Understand cloud services, VPC layout design, EC2/S3 resources provisioning, and IAM policies.',
            platformOrResource: 'Amazon Web Services / A Cloud Guru'
          },
          {
            title: 'Build a scalable fullstack CRM system',
            type: 'Practice Project',
            description: 'Incorporate PostgreSQL indexes, database connection pool sizing, and JWT authentication flows.',
            platformOrResource: 'Independent Project'
          }
        ]
      },
      {
        level: 'Advanced',
        resources: [
          {
            title: 'Designing Data-Intensive Applications by Martin Kleppmann',
            type: 'Course',
            description: 'Deep dive into storage engine structures, replication, partitioning, and consensus models.',
            platformOrResource: 'O\'Reilly Media / Bookstore'
          },
          {
            title: 'Kubernetes (K8s) Cluster Deployment Strategy',
            type: 'Technology',
            description: 'Design and deploy multi-region container orchestration nodes with horizontal scaling configs.',
            platformOrResource: 'Linux Foundation / CNCF'
          }
        ]
      }
    ]
  };

  const prompt = buildLearningRecommendationsPrompt(resumeData, targetRole);
  const result = await runGeminiRequest<LearningRecommendation>('learning', prompt, fallback, { targetRole }, options);
  trackCareerAnalytics('career_learning_generated', { targetRole, source: result.source });
  return result;
}

export async function generateWeeklyGoals(
  resumeData: any,
  targetRole: string,
  options?: { signal?: AbortSignal }
): Promise<AIResponse<WeeklyGoal> & WeeklyGoal> {
  const fallback: WeeklyGoal = {
    goals: [
      {
        id: 'goal-1',
        title: 'Refactor Codebase Module',
        description: 'Clean up code structures in a target module to use standard clean architecture paradigms.',
        completed: false
      },
      {
        id: 'goal-2',
        title: 'Design distributed diagram',
        description: 'Create a scalable, distributed messaging system schema utilizing Mermaid or Draw.io.',
        completed: false
      },
      {
        id: 'goal-3',
        title: 'Study messaging brokers trade-offs',
        description: 'Compare transaction boundaries, delivery guarantees, and backpressures of RabbitMQ vs Kafka.',
        completed: false
      },
      {
        id: 'goal-4',
        title: 'Conduct architecture peer reviews',
        description: 'Analyze 3 PRs on your engineering team, evaluating system design and memory management rules.',
        completed: false
      },
      {
        id: 'goal-5',
        title: 'Schedule tech mentor discussion',
        description: 'Request 30 minutes with a Senior or Staff teammate to talk about promotion standards.',
        completed: false
      }
    ]
  };

  const prompt = buildWeeklyGoalsPrompt(resumeData, targetRole);
  const result = await runGeminiRequest<WeeklyGoal>('goals', prompt, fallback, { targetRole }, options);
  trackCareerAnalytics('career_goals_generated', { targetRole, source: result.source });
  return result;
}

export async function generateActionPlan(
  resumeData: any,
  targetRole: string,
  options?: { signal?: AbortSignal }
): Promise<AIResponse<ActionPlan> & ActionPlan> {
  const fallback: ActionPlan = {
    confidenceScore: 88,
    plan30: {
      milestones: [
        { title: 'Complete a preliminary technical skills audit', difficulty: 'easy', priority: 'high' },
        { title: 'Configure local containerized development environment', difficulty: 'moderate', priority: 'medium' }
      ],
      tasks: [
        { title: 'Perform a skills audit on cloud platforms and configure a multi-stage Dockerized CI/CD pipeline locally.', completed: false, difficulty: 'moderate', priority: 'high' },
        { title: 'Read the first 5 chapters of Designing Data-Intensive Applications.', completed: false, difficulty: 'moderate', priority: 'medium' },
        { title: 'Analyze target job listings to document the top 5 requested tech tools.', completed: false, difficulty: 'easy', priority: 'low' }
      ],
      focusAreas: ['CI/CD Pipelines', 'System Architecture Foundations', 'Market Gap Analysis'],
      weeklySuggestions: ['Week 1: Perform audit & read Chapter 1', 'Week 2: Dockerize setup & read Chapters 2-3', 'Week 3: Map job specs & read Chapters 4-5', 'Week 4: Review audit with peer/mentor'],
      estimatedHoursPerWeek: 8
    },
    plan60: {
      milestones: [
        { title: 'Build a functional backend proof-of-concept', difficulty: 'moderate', priority: 'high' },
        { title: 'Implement distributed database caching', difficulty: 'moderate', priority: 'high' }
      ],
      tasks: [
        { title: 'Engage in a backend-focused project at work or write a high-fidelity open-source service.', completed: false, difficulty: 'challenging', priority: 'high' },
        { title: 'Study database caching patterns (Redis/Memcached) and query optimization strategies.', completed: false, difficulty: 'moderate', priority: 'high' },
        { title: 'Initiate system architecture peer reviews within your engineering team.', completed: false, difficulty: 'moderate', priority: 'medium' }
      ],
      focusAreas: ['High-performance Backend Services', 'Database Query Optimization', 'Team Collaboration & Code Quality'],
      weeklySuggestions: ['Week 5: System modeling & repository patterns', 'Week 6: Service coding & unit tests', 'Week 7: Cache policies & benchmarking query performance', 'Week 8: Conduct first code architecture review session'],
      estimatedHoursPerWeek: 12
    },
    plan90: {
      milestones: [
        { title: 'Lead a design review session', difficulty: 'challenging', priority: 'high' },
        { title: 'Establish standard team-wide code reviews', difficulty: 'moderate', priority: 'medium' }
      ],
      tasks: [
        { title: 'Actively mentor a junior teammate or lead a complex system design sprint.', completed: false, difficulty: 'challenging', priority: 'high' },
        { title: 'Publish a technical write-up or present a brown-bag system architecture session.', completed: false, difficulty: 'moderate', priority: 'medium' },
        { title: 'Request feedback on promotion parameters from engineering directors.', completed: false, difficulty: 'easy', priority: 'low' }
      ],
      focusAreas: ['Technical Mentorship', 'System Design Leadership', 'Career Advancement Metrics'],
      weeklySuggestions: ['Week 9: Structure a sprint layout & outline topics', 'Week 10: Run design review & deliver presentation', 'Week 11: Set up junior teammate 1-on-1 checkins', 'Week 12: Collect promo feedback & plan next steps'],
      estimatedHoursPerWeek: 10
    }
  };

  const prompt = buildActionPlanPrompt(resumeData, targetRole);
  const result = await runGeminiRequest<ActionPlan>('action-plan', prompt, fallback, { targetRole }, options);
  trackCareerAnalytics('career_action_plan_generated', { targetRole, source: result.source });
  return result;
}

export async function generateInterviewPreparation(
  resumeData: any,
  targetRole: string,
  options: { type?: 'questions' | 'evaluation'; input?: string; signal?: AbortSignal } = {}
): Promise<AIResponse<InterviewPrep> & InterviewPrep> {
  const { type = 'questions', input = '' } = options;

  if (type === 'questions') {
    const fallback: InterviewPrep = {
      questions: [
        `Based on your resume and target role of ${targetRole}, how do you handle scaling databases when query volume spikes?`,
        `Tell me about a time you had to optimize page load latency or system performance. What was your strategy?`,
        `How do you prioritize learning new tools vs using standard frameworks when deadlines are tight?`
      ]
    };

    const prompt = buildInterviewPrompt(resumeData, targetRole, { type });
    const result = await runGeminiRequest<InterviewPrep>('mock-questions', prompt, fallback, { targetRole, type }, options);
    trackCareerAnalytics('career_interview_generated', { targetRole, type, source: result.source });
    return result;
  } else {
    const fallback: InterviewPrep = {
      score: 82,
      feedback: 'Great job! Your answers show strong technical vocabulary and you naturally structure your experience around database indexing and scalability constraints. To improve further, make sure to clearly quantify the exact business results (e.g. % faster, resources saved) at the end of each story.',
      starCritique: 'The Situation and Actions were described perfectly. Emphasize the Result section more by linking query optimization directly to server cost savings or transactional conversions.'
    };

    const prompt = buildInterviewPrompt(resumeData, targetRole, { type, input });
    const result = await runGeminiRequest<InterviewPrep>('mock-interview-evaluation', prompt, fallback, { targetRole, type, input }, options);
    
    const score = scoreClamping(result.score ?? 0);
    const finalResult = {
      ...result,
      score,
      data: result.data ? { ...result.data, score } : undefined
    };
    
    trackCareerAnalytics('career_interview_generated', { targetRole, type, source: finalResult.source });
    return finalResult;
  }
}

export async function generateStarAnswers(
  input: string,
  resumeData?: any,
  options?: { signal?: AbortSignal }
): Promise<AIResponse<StarAnswer> & StarAnswer> {
  const fallback: StarAnswer = {
    situation: 'Our service was experiencing a high volume of concurrent users which caused the page rendering to slow down and block transactions.',
    task: 'My responsibility was to optimize the database query latency and caching mechanisms to handle high concurrency during flash sales.',
    action: 'I refactored the legacy queries to implement indexed sub-joins, and added a Redis database caching layer with an eviction policy for hot catalog items.',
    result: 'Reduced catalog page response times by 40% and successfully supported a peak load of 15,000 concurrent active users with zero downtime.',
    optimizedBullet: 'Refactored legacy catalog queries with database indexing and a Redis caching layer, reducing page load times by 40% and supporting peak loads of 15k concurrent users.'
  };

  const prompt = buildStarAnswersPrompt(input, resumeData);
  const result = await runGeminiRequest<StarAnswer>('star', prompt, fallback, { input }, options);
  trackCareerAnalytics('career_star_answers_generated', { source: result.source });
  return result;
}

export async function generateSalaryGuidance(
  targetRole: string,
  resumeData?: any,
  options?: { signal?: AbortSignal }
): Promise<AIResponse<SalaryGuidance> & SalaryGuidance> {
  const fallback: SalaryGuidance = {
    min: 120000,
    median: 155000,
    max: 185000,
    currency: 'USD',
    topSkills: ['System Architecture', 'AWS/GCP Cloud', 'Kubernetes/Docker', 'Database Optimization (PostgreSQL Sharding)', 'Go/Rust development'],
    tips: [
      'Highlight metrics (dollars saved, latency reduced) to anchor negotiations in business value.',
      'Always negotiate base salary rather than relying entirely on non-guaranteed bonuses.',
      'Reference sector benchmarks (Levels.fyi, Glassdoor) for equivalent seniority levels.'
    ]
  };

  const prompt = buildSalaryPrompt(targetRole, resumeData);
  const result = await runGeminiRequest<SalaryGuidance>('salary', prompt, fallback, { targetRole }, options);
  trackCareerAnalytics('career_salary_generated', { targetRole, source: result.source });
  return result;
}

export async function generateCareerTransitionPlan(
  resumeData: any,
  targetRole: string,
  options: { type?: 'promotion' | 'transition'; signal?: AbortSignal } = {}
): Promise<AIResponse<CareerTransition> & CareerTransition> {
  const { type = 'transition' } = options;

  if (type === 'promotion') {
    const fallback: CareerTransition = {
      readiness: 72,
      strengths: [
        `Strong domain expertise.`,
        'High-quality, clean codebase contributions.',
        'Proven execution consistency in feature delivery.'
      ],
      blockers: [
        'Lacks visibility in system design decision-making panels.',
        'Needs to demonstrate proactive architectural foresight rather than just task execution.',
        'Requires more clear evidence of technical coaching and mentorship.'
      ]
    };

    const prompt = buildTransitionPrompt(resumeData, targetRole, { type });
    const result = await runGeminiRequest<CareerTransition>('promotion', prompt, fallback, { targetRole, type }, options);
    
    const readiness = confidenceNormalization(result.readiness ?? 0);
    const strengths = removeDuplicateStrings(result.strengths ?? []);
    const blockers = removeDuplicateStrings(result.blockers ?? []);
    
    const finalResult = {
      ...result,
      readiness,
      strengths,
      blockers,
      data: result.data ? {
        ...result.data,
        readiness,
        strengths,
        blockers
      } : undefined
    };
    
    trackCareerAnalytics('career_transition_generated', { targetRole, type, source: finalResult.source });
    return finalResult;
  } else {
    const fallback: CareerTransition = {
      advice: [
        `Reframe your resume title to highlight transferable engineering capabilities rather than specific sub-technologies.`,
        `Develop and deploy 2 high-impact fullstack or system services to illustrate versatility beyond boundaries.`,
        `Participate in cross-functional working groups to learn systems architecture, data pipeline operations, or site reliability engineering workflows.`
      ],
      strategy: 'Focus on highlighting system scalability, API integration metrics, and databases on your resume. De-emphasize niche frontend/UI-only bullet points to capture backend recruiters interest.'
    };

    const prompt = buildTransitionPrompt(resumeData, targetRole, { type });
    const result = await runGeminiRequest<CareerTransition>('transition', prompt, fallback, { targetRole, type }, options);
    
    const advice = removeDuplicateStrings(result.advice ?? []);
    const finalResult = {
      ...result,
      advice,
      data: result.data ? {
        ...result.data,
        advice
      } : undefined
    };
    
    trackCareerAnalytics('career_transition_generated', { targetRole, type, source: finalResult.source });
    return finalResult;
  }
}

// ─── FUTURE MODULE STUBS ─────────────────────────────────────────────────────

export async function generateIndustryInsights(
  resumeData?: any,
  targetRole?: string,
  options?: { signal?: AbortSignal }
): Promise<AIResponse<any>> {
  return {
    success: true,
    data: null,
    source: 'mock',
    generatedAt: new Date().toISOString(),
    schemaVersion: '1.0'
  };
}

export async function generateNetworkingAdvice(
  resumeData?: any,
  targetRole?: string,
  options?: { signal?: AbortSignal }
): Promise<AIResponse<any>> {
  return {
    success: true,
    data: null,
    source: 'mock',
    generatedAt: new Date().toISOString(),
    schemaVersion: '1.0'
  };
}

export async function generatePortfolioFeedback(
  resumeData?: any,
  targetRole?: string,
  options?: { signal?: AbortSignal }
): Promise<AIResponse<any>> {
  return {
    success: true,
    data: null,
    source: 'mock',
    generatedAt: new Date().toISOString(),
    schemaVersion: '1.0'
  };
}

export async function generateLinkedInOptimization(
  resumeData?: any,
  targetRole?: string,
  options?: { signal?: AbortSignal }
): Promise<AIResponse<any>> {
  return {
    success: true,
    data: null,
    source: 'mock',
    generatedAt: new Date().toISOString(),
    schemaVersion: '1.0'
  };
}

export async function generatePersonalBranding(
  resumeData?: any,
  targetRole?: string,
  options?: { signal?: AbortSignal }
): Promise<AIResponse<any>> {
  return {
    success: true,
    data: null,
    source: 'mock',
    generatedAt: new Date().toISOString(),
    schemaVersion: '1.0'
  };
}

export async function generateCertificationPlan(
  resumeData?: any,
  targetRole?: string,
  options?: { signal?: AbortSignal }
): Promise<AIResponse<any>> {
  return {
    success: true,
    data: null,
    source: 'mock',
    generatedAt: new Date().toISOString(),
    schemaVersion: '1.0'
  };
}

export async function generateLeadershipPlan(
  resumeData?: any,
  targetRole?: string,
  options?: { signal?: AbortSignal }
): Promise<AIResponse<any>> {
  return {
    success: true,
    data: null,
    source: 'mock',
    generatedAt: new Date().toISOString(),
    schemaVersion: '1.0'
  };
}

export async function generateProductivityPlan(
  resumeData?: any,
  targetRole?: string,
  options?: { signal?: AbortSignal }
): Promise<AIResponse<any>> {
  return {
    success: true,
    data: null,
    source: 'mock',
    generatedAt: new Date().toISOString(),
    schemaVersion: '1.0'
  };
}

export async function generateWeeklyReview(
  resumeData?: any,
  targetRole?: string,
  options?: { signal?: AbortSignal }
): Promise<AIResponse<any>> {
  return {
    success: true,
    data: null,
    source: 'mock',
    generatedAt: new Date().toISOString(),
    schemaVersion: '1.0'
  };
}

export async function generateHabitBuilder(
  resumeData?: any,
  targetRole?: string,
  options?: { signal?: AbortSignal }
): Promise<AIResponse<any>> {
  return {
    success: true,
    data: null,
    source: 'mock',
    generatedAt: new Date().toISOString(),
    schemaVersion: '1.0'
  };
}
