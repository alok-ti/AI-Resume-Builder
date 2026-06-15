/**
 * Comprehensive TypeScript Type Definitions for AI Career Coach.
 */

// ─── SHARED ENUMS AND UNION TYPES ───────────────────────────────────────────

export type AIResponseSource = 'gemini' | 'mock' | 'cache';

export type Priority = 'critical' | 'important' | 'nice-to-have';

export type ConfidenceLevel = 'high' | 'medium' | 'low';

export type GoalStatus = 'pending' | 'in-progress' | 'completed';

// ─── BASE UTILITY INTERFACES ──────────────────────────────────────────────────

export interface ScoredItem {
  readonly score?: number;
}

export interface ConfidenceItem {
  readonly confidence?: number;
}

export interface Timestamped {
  readonly generatedAt?: string;
}

// ─── GENERAL RESPONSE & METADATA WRAPPERS ────────────────────────────────────

export interface AIResponse<T> {
  readonly success: boolean;
  readonly data?: T;
  readonly error?: string;
  readonly source: AIResponseSource;
  readonly generatedAt: string;
  readonly schemaVersion: '1.0';
}

export interface AIMetadata {
  readonly source: AIResponseSource;
  readonly generatedAt: string;
  readonly schemaVersion: '1.0';
}

// ─── OPERATIONAL & DATA SYSTEM MODELS ────────────────────────────────────────

export interface CacheEntry<T> {
  readonly data: T;
  readonly createdAt: number;
}

export interface VersionHistory<T> {
  readonly versions: readonly T[];
  readonly currentIndex: number;
}

export interface PaginationState {
  readonly page: number;
  readonly pageSize: number;
}

// ─── TELEMETRY & ANALYTICS TYPES ─────────────────────────────────────────────

export type CareerAnalyticsEvent =
  | 'career_roadmap_generated'
  | 'career_skill_gap_generated'
  | 'career_learning_generated'
  | 'career_goals_generated'
  | 'career_action_plan_generated'
  | 'career_interview_generated'
  | 'career_star_answers_generated'
  | 'career_salary_generated'
  | 'career_transition_generated';

// ─── ROADMAP TYPES ──────────────────────────────────────────────────────────

export interface CareerRoadmapStage {
  readonly title: string;
  readonly description: string;
  readonly tasks: readonly string[];
}

export interface CareerRoadmap {
  readonly currentStage: CareerRoadmapStage;
  readonly nextStage: CareerRoadmapStage;
  readonly longTermGoal: {
    readonly title: string;
    readonly description: string;
    readonly strategy: string;
  };
}

// ─── SKILL GAP TYPES ─────────────────────────────────────────────────────────

export interface SkillGapItem extends ConfidenceItem {
  readonly skill: string;
  readonly category: 'technical' | 'soft';
  readonly type: 'missing' | 'high-demand' | 'emerging';
  readonly whyItMatters: string;
  readonly expectedImpact: string;
  readonly whereToLearn: string;
}

export interface SkillGap extends ScoredItem {
  readonly score: number;
  readonly gaps: readonly SkillGapItem[];
}

// ─── LEARNING RECOMMENDATION TYPES ───────────────────────────────────────────

export interface LearningResource {
  readonly title: string;
  readonly type: 'Course' | 'Certification' | 'Technology' | 'Practice Project';
  readonly description: string;
  readonly platformOrResource: string;
}

export interface LearningRecommendationLevel {
  readonly level: 'Beginner' | 'Intermediate' | 'Advanced';
  readonly resources: readonly LearningResource[];
}

export interface LearningRecommendation {
  readonly levels: readonly LearningRecommendationLevel[];
}

// ─── WEEKLY GOAL TYPES ───────────────────────────────────────────────────────

export interface WeeklyGoalItem {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly completed: boolean;
  readonly status?: GoalStatus;
}

export interface WeeklyGoal {
  readonly goals: readonly WeeklyGoalItem[];
}

// ─── ACTION PLAN TYPES ───────────────────────────────────────────────────────

export interface ActionPlanTask {
  readonly title: string;
  readonly completed?: boolean;
  readonly difficulty?: 'easy' | 'moderate' | 'challenging';
  readonly priority?: 'high' | 'medium' | 'low';
}

export interface ActionPlanMilestone {
  readonly title: string;
  readonly difficulty?: 'easy' | 'moderate' | 'challenging';
  readonly priority?: 'high' | 'medium' | 'low';
}

export interface ActionPlanPhase {
  readonly milestones: readonly (string | ActionPlanMilestone)[];
  readonly tasks: readonly ActionPlanTask[];
  readonly focusAreas: readonly string[];
  readonly weeklySuggestions?: readonly string[];
  readonly estimatedHoursPerWeek?: number;
}

export interface ActionPlan {
  readonly plan30: ActionPlanPhase;
  readonly plan60: ActionPlanPhase;
  readonly plan90: ActionPlanPhase;
  readonly confidenceScore?: number;
}

// ─── INTERVIEW PREP TYPES ────────────────────────────────────────────────────

export interface InterviewPrep extends ScoredItem {
  readonly questions?: readonly string[];
  readonly score?: number;
  readonly feedback?: string;
  readonly starCritique?: string;
}

// ─── STAR ANSWER TYPES ───────────────────────────────────────────────────────

export interface StarAnswer {
  readonly situation: string;
  readonly task: string;
  readonly action: string;
  readonly result: string;
  readonly optimizedBullet: string;
}

// ─── SALARY GUIDANCE TYPES ───────────────────────────────────────────────────

export interface SalaryGuidance {
  readonly min: number;
  readonly median: number;
  readonly max: number;
  readonly currency: string;
  readonly topSkills: readonly string[];
  readonly tips: readonly string[];
}

// ─── CAREER TRANSITION TYPES ─────────────────────────────────────────────────

export interface CareerTransition extends ScoredItem {
  readonly readiness?: number;
  readonly strengths?: readonly string[];
  readonly blockers?: readonly string[];
  readonly advice?: readonly string[];
  readonly strategy?: string;
}

// ─── FUTURE CAPABILITIES PLACEHOLDER TYPES ───────────────────────────────────

/* eslint-disable @typescript-eslint/no-empty-object-type */
export interface IndustryInsights {}
export interface NetworkingAdvice {}
export interface PortfolioFeedback {}
export interface LinkedInOptimization {}
export interface PersonalBranding {}
export interface CertificationPlan {}
export interface LeadershipPlan {}
export interface ProductivityPlan {}
export interface WeeklyReview {}
export interface HabitBuilder {}
