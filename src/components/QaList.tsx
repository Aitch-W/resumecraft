import type { InterviewQuestion } from '../ai'

export function AnswerReveal({ question }: { question: InterviewQuestion }) {
  if (!question.modelAnswer && !question.answer) return null
  return (
    <details className="qa-a">
      <summary>{question.modelAnswer ? '查看完整标准回答' : '参考答案与作答要点'}</summary>
      {question.modelAnswer && <div className="qa-model"><strong>标准回答</strong><p>{question.modelAnswer}</p></div>}
      {question.answer && <div className="qa-points"><strong>作答要点</strong><p>{question.answer}</p></div>}
    </details>
  )
}

export function QaList({ questions }: { questions: InterviewQuestion[] }) {
  return (
    <ol className="qa-list">
      {questions.map((item, index) => (
        <li key={`${index}-${item.question.slice(0, 12)}`}>
          <p className="qa-q">{item.question}</p>
          <AnswerReveal question={item} />
        </li>
      ))}
    </ol>
  )
}