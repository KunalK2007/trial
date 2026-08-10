export const calculateMatchScore = (studentSkills: string[], requiredSkills: string[]): number => {
  if (requiredSkills.length === 0) return 100;
  if (studentSkills.length === 0) return 0;
  
  const studentSkillsLower = studentSkills.map(s => s.toLowerCase().trim());
  const requiredSkillsLower = requiredSkills.map(s => s.toLowerCase().trim());
  
  let matchCount = 0;
  
  for (const reqSkill of requiredSkillsLower) {
    // Simple substring match for "lightweight AI"
    if (studentSkillsLower.some(stuSkill => stuSkill.includes(reqSkill) || reqSkill.includes(stuSkill))) {
      matchCount++;
    }
  }
  
  return Math.round((matchCount / requiredSkillsLower.length) * 100);
};
