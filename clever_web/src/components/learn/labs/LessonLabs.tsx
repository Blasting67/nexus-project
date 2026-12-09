import React from 'react'
import { LESSON_LABS } from './labRegistry'

export const LessonLabs: React.FC<{ lessonId: string }> = ({ lessonId }) => {
  const labs = LESSON_LABS[lessonId] || []
  return (
    <div className="space-y-6">
      {labs.map((Lab, index) => (
        <Lab key={index} />
      ))}
    </div>
  )
}
