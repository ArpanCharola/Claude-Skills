---

## name: job-hunt
description: Triggers when a user shares their resume/profile and searches for job listings. Extracts candidate data, queries the Indeed MCP connector, scores matches, identifies skill gaps, and returns a ranked table with apply links.

# Job-Hunt

Follow this end-to-end job discovery workflow when a user provides a resume (PDF/DOCX/Text) and expresses job search intent. If the resume is missing, prompt the user to attach it or describe their tech stack, experience level, and target role before proceeding.

## Instructions

**Step 1: Extract Candidate Profile**
Parse the resume and extract: Full Name, Total Years of Experience (0 = fresher), Target Roles, Tech Stack, Education, Certifications, Projects, Locations, and explicitly stated Soft Skills. Display this extracted profile as a summary before searching.

**Step 2: Search Jobs via Indeed MCP**
Run separate queries for each location requested, plus one for Remote. Search 2–3 title variants per role (e.g., "Software Developer", "Software Engineer", "SDE"). Strictly filter by experience; never return roles requiring more experience than the candidate has. Extract the company name, job title, experience range, salary, direct apply URL, and required skills for each listing.

**Step 3: Score & Analyze Each Listing**
Calculate a Resume Match Score based on tech stack (50%), experience (25%), domain/projects (15%), and education (10%). Filter out any listing below a 40% match. Identify specific missing skills from the job description (e.g., "Kubernetes"). Write one actionable, recruiter-perspective note per listing (e.g., "Startup — smaller applicant pool, apply quickly.").

**Step 4: Output Ranked Table**
Present results in a markdown table sorted by the Resume Match Score (highest first). Columns must include: #, Company, Role, Exp Required, Salary, Apply Link, Match Score (with emoji: 🟢 for 80-100%, 🟡 for 50-79%), Skills Missing, and Note.

**Step 5: Quick Summary**
Provide a brief post-table summary noting total listings found, strong matches (≥80%), moderate matches (50-79%), the top recommendation, the most common skill gap, and a suggested action to improve matching.

**Step 6: Application Strategy Tips**
If the candidate is a fresher or has under 2 years of experience, append a brief section with actionable job-hunting tips, such as tailoring resumes per role track, focusing on strong matches, and quickly upskilling common gaps.

---

## Examples

* "I'm looking for a job as an SDE in Bangalore, here is my resume."
* "Help me find AI/ML jobs in Pune or Remote. I just graduated."
* "Match my attached CV to Full Stack Developer openings."

---

## Guidelines

* **Data Integrity:** Apply links must be real Indeed URLs. Never fabricate links. If a URL is unavailable, skip the listing entirely.
* **Strict Experience Match:** Do not return clearly under-leveled roles (unless requested) or roles demanding more experience than the candidate possesses.
* **Salary Data:** If a salary is not listed, write "Not disclosed". Never guess or estimate salaries.
* **Missing Skills:** List specific missing technologies directly from the JD, avoiding vague terms like "DevOps experience" or "Cloud skills".
* **Edge Cases:** If Indeed returns 0 results, state this clearly and suggest broader role titles or additional cities. Deduplicate identical listings across locations by company and role title.