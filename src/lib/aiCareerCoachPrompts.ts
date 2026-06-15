/**
 * Centralized Prompt Builders for AI Career Coach.
 */

export const SHARED_INTEGRITY_INSTRUCTIONS = `
CRITICAL DATA INTEGRITY RULES:
1. Never fabricate, invent, or hallucinate skills, experiences, job roles, projects, certifications, or education details.
2. Use ONLY facts directly supported by the candidate's provided resume/profile data.
3. Do not formulate dates or metrics that are not in the profile.
4. If candidate profile information is insufficient or missing to formulate a response suited for the target role, explicitly state "Information is insufficient in the profile" in descriptions or reasoning.
`;

export function buildCareerRoadmapPrompt(resumeData: any, targetRole: string): string {
  const skills = resumeData?.skills?.technicalSkills || [];
  const experience = resumeData?.workExperience || [];
  const projects = resumeData?.projects || [];
  const education = resumeData?.education || [];

  return `
    You are an expert career strategy planner and hiring consultant.
    
    Candidate Context:
    - Target Role: "${targetRole}"
    - Technical/Soft Skills: ${JSON.stringify(skills)}
    - Work Experience & Level: ${JSON.stringify(experience)}
    - Key Projects: ${JSON.stringify(projects)}
    - Education: ${JSON.stringify(education)}

    Build a customized, actionable career roadmap for the candidate based STRICTLY on their skills, experience level, projects, education, and target role. Do not invent any historical achievements.
    
    The roadmap must define the candidate's journey in three parts:
    1. Current Stage: Where the candidate is now based on their skills and experience.
    2. Next Stage: The immediate transition phase with actionable tasks to build up towards the target role.
    3. Long-Term Goal: The final stage matching the target role with the strategic direction to sustain it.

    ${SHARED_INTEGRITY_INSTRUCTIONS}

    Return a JSON object containing:
    {
      "currentStage": {
        "title": "Current career level and title",
        "description": "Short summary of current capabilities based on their experience level, education, and skills",
        "tasks": ["What they should focus on solidifying in their current role/stack"]
      },
      "nextStage": {
        "title": "Immediate target milestone/title",
        "description": "Short explanation of the transition step",
        "tasks": ["Actionable, realistic tasks, upskilling steps, or projects to bridge the gap"]
      },
      "longTermGoal": {
        "title": "Target Role title",
        "description": "Summary of the long-term career outcome",
        "strategy": "Core strategic approach to achieve and maintain this level"
      }
    }

    Constraints:
    - Return ONLY the raw JSON string. Do not wrap in markdown code blocks.
  `;
}

export function buildSkillGapPrompt(resumeData: any, jobDescription: string, targetRole: string): string {
  return `
    You are an expert career strategy planner and hiring consultant.
    Analyze the candidate's resume data:
    ${JSON.stringify(resumeData, null, 2)}

    Compare the candidate's resume against the target role: "${targetRole}" and job description: "${jobDescription}".
    Identify the skill and experience gaps the candidate needs to fill.
    Specifically categorize gaps into three types:
    - "missing": Core requirements for the role that are not present in the candidate's profile.
    - "high-demand": Crucial skills that are currently highly sought after in the industry for this target role.
    - "emerging": Modern technologies or practices that are rising in adoption for this role.

    ${SHARED_INTEGRITY_INSTRUCTIONS}

    Return a JSON object containing:
    {
      "score": 65, // estimated percentage match from 0 to 100
      "gaps": [
        {
          "skill": "Skill Name",
          "category": "technical" or "soft",
          "type": "missing" or "high-demand" or "emerging",
          "whyItMatters": "Explain why this skill matters for the target role",
          "expectedImpact": "The estimated positive impact of acquiring this skill (e.g. High, Medium, Low)",
          "whereToLearn": "Realistic places to acquire this skill (e.g. specific certification, platform, course title)"
        }
      ]
    }

    Constraints:
    - Return ONLY the raw JSON string. Do not wrap in markdown code blocks.
  `;
}

export function buildLearningRecommendationsPrompt(resumeData: any, targetRole: string): string {
  return `
    You are an expert career strategy planner and hiring consultant.
    Analyze the candidate's resume data:
    ${JSON.stringify(resumeData, null, 2)}

    Suggest specific upskilling and learning recommendations to bridge the gap between the candidate's current profile and the target role: "${targetRole}".
    
    You must structure recommendations into three specific levels:
    - "Beginner": Basic concepts, foundation tools, introductory tutorials.
    - "Intermediate": In-depth courses, core certifications, main technologies, intermediate practice projects.
    - "Advanced": Expert-level architectures, high-level certifications, deep dive tools, real-world scale practice projects.

    For each level, suggest a variety of resources containing:
    - "Course"
    - "Certification"
    - "Technology"
    - "Practice Project"

    ${SHARED_INTEGRITY_INSTRUCTIONS}

    Return a JSON object containing:
    {
      "levels": [
        {
          "level": "Beginner",
          "resources": [
            {
              "title": "Title of the course, certification, technology, or project",
              "type": "Course" | "Certification" | "Technology" | "Practice Project",
              "description": "Short description of what to learn or build and why it matters",
              "platformOrResource": "Coursera, Udemy, AWS, GitHub, etc."
            }
          ]
        },
        {
          "level": "Intermediate",
          "resources": [
            {
              "title": "Title of the course, certification, technology, or project",
              "type": "Course" | "Certification" | "Technology" | "Practice Project",
              "description": "Short description of what to learn or build and why it matters",
              "platformOrResource": "Coursera, Udemy, AWS, GitHub, etc."
            }
          ]
        },
        {
          "level": "Advanced",
          "resources": [
            {
              "title": "Title of the course, certification, technology, or project",
              "type": "Course" | "Certification" | "Technology" | "Practice Project",
              "description": "Short description of what to learn or build and why it matters",
              "platformOrResource": "Coursera, Udemy, AWS, GitHub, etc."
            }
          ]
        }
      ]
    }

    Constraints:
    - Return ONLY the raw JSON string. Do not wrap in markdown code blocks.
  `;
}

export function buildWeeklyGoalsPrompt(resumeData: any, targetRole: string): string {
  return `
    You are an expert career strategy planner and hiring consultant.
    Analyze the candidate's resume data:
    ${JSON.stringify(resumeData, null, 2)}

    Based on the candidate's current resume and target role: "${targetRole}", generate exactly 5 actionable weekly goals for this week to improve skills, prepare for interviews, or optimize their portfolio.
    Each goal must contain a clear, concise Title, a detailed Description of how to achieve it, and a "completed" state set to false.

    ${SHARED_INTEGRITY_INSTRUCTIONS}

    Return a JSON object containing:
    {
      "goals": [
        {
          "id": "goal-1", // incremental id string (e.g. goal-1, goal-2)
          "title": "Clear Goal Title",
          "description": "Detailed explanation of what needs to be done and why",
          "completed": false
        }
      ]
    }

    Constraints:
    - Return ONLY the raw JSON string. Do not wrap in markdown code blocks.
  `;
}

export function buildActionPlanPrompt(resumeData: any, targetRole: string): string {
  return `
    You are an expert career strategy planner and hiring consultant.
    Analyze the candidate's resume data:
    ${JSON.stringify(resumeData, null, 2)}

    Generate a personalized 30-60-90 day readiness plan for the candidate to successfully prepare for the target role: "${targetRole}".
    
    CRITICAL RULES FOR RECOMMENDATIONS:
    1. Recommendations must remain realistic and achievable based strictly on the candidate's profile. Avoid extreme workloads.
    2. Never guarantee outcomes, interviews, promotions, offers, employment, or career outcomes. AI recommendations are guidance only and do not guarantee career outcomes.
    3. Include a confidenceScore parameter representing your confidence (0-100) in this plan given the provided resume context.
    4. For each phase, include estimatedHoursPerWeek (must be clamped strictly between 1 and 20 hours/week, representing a reasonable workload).

    For each phase (plan30, plan60, plan90), provide:
    - milestones: List of objects containing:
      - title: The milestone goal description.
      - difficulty: 'easy' | 'moderate' | 'challenging'
      - priority: 'high' | 'medium' | 'low'
    - tasks: List of objects containing:
      - title: Actionable task description.
      - completed: false
      - difficulty: 'easy' | 'moderate' | 'challenging'
      - priority: 'high' | 'medium' | 'low'
    - focusAreas: List of critical skill or technology names to concentrate on.
    - weeklySuggestions (optional): List of weekly breakdown suggestions/topics for that 30-day block.

    ${SHARED_INTEGRITY_INSTRUCTIONS}

    Return a JSON object containing:
    {
      "confidenceScore": 85, // number 0-100
      "plan30": {
        "milestones": [
          { "title": "Milestone description", "difficulty": "moderate", "priority": "high" }
        ],
        "tasks": [
          { "title": "Task description", "completed": false, "difficulty": "easy", "priority": "medium" }
        ],
        "focusAreas": ["Skill Area 1", "Skill Area 2"],
        "weeklySuggestions": ["Week 1: Foundations", "Week 2: Setup"],
        "estimatedHoursPerWeek": 8 // clamped 1-20
      },
      "plan60": {
        "milestones": [
          { "title": "Milestone description", "difficulty": "moderate", "priority": "high" }
        ],
        "tasks": [
          { "title": "Task description", "completed": false, "difficulty": "moderate", "priority": "high" }
        ],
        "focusAreas": ["Skill Area 1", "Skill Area 2"],
        "weeklySuggestions": ["Week 5: Core integrations", "Week 6: Caching"],
        "estimatedHoursPerWeek": 12 // clamped 1-20
      },
      "plan90": {
        "milestones": [
          { "title": "Milestone description", "difficulty": "challenging", "priority": "medium" }
        ],
        "tasks": [
          { "title": "Task description", "completed": false, "difficulty": "challenging", "priority": "high" }
        ],
        "focusAreas": ["Skill Area 1", "Skill Area 2"],
        "weeklySuggestions": ["Week 9: Leadership audit", "Week 10: Scaling"],
        "estimatedHoursPerWeek": 15 // clamped 1-20
      }
    }

    Constraints:
    - Return ONLY the raw JSON string. Do not wrap in markdown code blocks.
  `;
}

export function buildInterviewPrompt(
  resumeData: any,
  targetRole: string,
  options: { type?: 'questions' | 'evaluation'; input?: string } = {}
): string {
  const { type = 'questions', input = '' } = options;

  if (type === 'questions') {
    return `
      You are an expert technical interviewer.
      Analyze the candidate's resume data:
      ${JSON.stringify(resumeData, null, 2)}

      Generate exactly 3 customized interview questions for the candidate based on their resume and the target role: "${targetRole}".
      The questions should challenge their specific experience, technical skills, and behavioral traits suitable for the level.

      ${SHARED_INTEGRITY_INSTRUCTIONS}

      Return a JSON object containing:
      {
        "questions": ["Question 1", "Question 2", "Question 3"]
      }

      Constraints:
      - Return ONLY the raw JSON string. Do not wrap in markdown code blocks.
    `;
  } else {
    return `
      You are an expert technical interviewer and performance assessor.
      Evaluate the user's answers to the mock interview questions.
      The questions and user's answers are provided as: "${input}".

      ${SHARED_INTEGRITY_INSTRUCTIONS}

      Return a JSON object containing:
      {
        "score": 85,
        "feedback": "Overall performance feedback...",
        "starCritique": "Critique focusing on Situation, Task, Action, and Result details..."
      }

      Constraints:
      - Return ONLY the raw JSON string. Do not wrap in markdown code blocks.
    `;
  }
}

export function buildStarAnswersPrompt(input: string, resumeData?: any): string {
  return `
    You are a professional resume writer and career coach.
    Take the user's raw experience bullet point or text: "${input}".
    ${resumeData ? `Contextualize using their resume data: ${JSON.stringify(resumeData, null, 2)}` : ''}

    Break it down into Situation, Task, Action, and Result, and generate a polished, optimized single STAR bullet point.

    ${SHARED_INTEGRITY_INSTRUCTIONS}

    Return a JSON object containing:
    {
      "situation": "Situation description...",
      "task": "Task description...",
      "action": "Action taken...",
      "result": "Result achieved...",
      "optimizedBullet": "Unified optimized bullet point"
    }

    Constraints:
    - Return ONLY the raw JSON string. Do not wrap in markdown code blocks.
  `;
}

export function buildSalaryPrompt(targetRole: string, resumeData?: any): string {
  return `
    You are an expert compensation analyst and career negotiator.
    Provide salary guidance benchmarks for the target role: "${targetRole}".
    ${resumeData ? `Analyze candidate location from context: ${JSON.stringify(resumeData?.personalInfo, null, 2)}` : ''}

    ${SHARED_INTEGRITY_INSTRUCTIONS}

    Return a JSON object containing:
    {
      "min": 110000,
      "median": 140000,
      "max": 175000,
      "currency": "USD" or match candidate location,
      "topSkills": ["High-paying skill 1", "High-paying skill 2"],
      "tips": ["Negotiation tip 1", "Negotiation tip 2"]
    }

    Constraints:
    - Return ONLY the raw JSON string. Do not wrap in markdown code blocks.
  `;
}

export function buildTransitionPrompt(
  resumeData: any,
  targetRole: string,
  options: { type?: 'promotion' | 'transition' } = {}
): string {
  const { type = 'transition' } = options;
  const currentTitle = resumeData?.personalInfo?.title || 'Professional';

  if (type === 'promotion') {
    return `
      You are an expert engineering manager and promotion assessor.
      Analyze the candidate's resume for promotion readiness to a senior or target level: "${targetRole}".
      Resume Data:
      ${JSON.stringify(resumeData, null, 2)}

      Estimate a readiness score (out of 100), key strengths, and blockers/growth areas.

      ${SHARED_INTEGRITY_INSTRUCTIONS}

      Return a JSON object containing:
      {
        "readiness": 75,
        "strengths": ["Strength 1 proving readiness", "Strength 2"],
        "blockers": ["Blocker/Gap to solve 1", "Blocker 2"]
      }

      Constraints:
      - Return ONLY the raw JSON string. Do not wrap in markdown code blocks.
    `;
  } else {
    return `
      You are a strategic career pivot coach.
      Provide strategic transition advice for pivoting from the candidate's current title "${currentTitle}" to: "${targetRole}".
      Resume Data:
      ${JSON.stringify(resumeData, null, 2)}

      Include key transferrable skills and repackaging strategy.

      ${SHARED_INTEGRITY_INSTRUCTIONS}

      Return a JSON object containing:
      {
        "advice": ["Transition advice 1", "Transition advice 2"],
        "strategy": "Core resume rebranding advice"
      }

      Constraints:
      - Return ONLY the raw JSON string. Do not wrap in markdown code blocks.
    `;
  }
}
