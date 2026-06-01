import { useEffect, useRef, useState } from 'react';
import { getAllCourses } from '../services/courses';
import { toDisplayText } from '../utils/displayValue';

const WELCOME_MESSAGE = {
  id: 0,
  from: 'bot',
  text: 'Hi! Ask me about the course catalog, categories, instructors, or pricing.',
  time: new Date()
};

function formatCourse(course) {
  return `**${course.title}**\nCategory: ${toDisplayText(course.category, 'General')} | Level: ${toDisplayText(course.level, 'Beginner')}\nInstructor: ${toDisplayText(course.instructor_name || course.instructor?.name, 'Instructor')}\nPrice: Free`;
}

function buildResponse(message, courses) {
  const text = message.trim().toLowerCase();

  if (!courses.length) {
    return 'I could not load the live course catalog yet. Please try again after the backend responds.';
  }

  if (/all courses|list courses|show courses|available courses|catalog/i.test(text)) {
    return courses.map((course, index) => `${index + 1}. ${formatCourse(course)}`).join('\n\n');
  }

  if (/categor|topic|subject/i.test(text)) {
    const categories = [...new Set(courses.map((course) => course.category).filter(Boolean))];
    return categories.length ? `Available categories:\n${categories.map((item) => `- ${item}`).join('\n')}` : 'No categories are available yet.';
  }

  if (/price|cost|fee|paid|free/i.test(text)) {
    return 'Courses are currently served as free courses by the backend.';
  }

  const matches = courses.filter((course) => {
    const haystack = `${course.title} ${course.description} ${course.category} ${course.level} ${course.instructor_name}`.toLowerCase();
    return text.length >= 2 && haystack.includes(text);
  });

  if (matches.length) {
    return matches.slice(0, 5).map(formatCourse).join('\n\n');
  }

  return 'I can answer from the live course catalog. Try asking "show courses", "categories", or a course topic.';
}

function MessageBubble({ msg }) {
  const isBot = msg.from === 'bot';
  return (
    <div className={`d-flex mb-3 ${isBot ? 'justify-content-start' : 'justify-content-end'}`}>
      <div className={`p-3 rounded-3 ${isBot ? 'bg-light text-dark' : 'bg-primary text-white'}`} style={{ maxWidth: 320, whiteSpace: 'pre-wrap' }}>
        {msg.text}
      </div>
    </div>
  );
}

export default function Chatbot() {
  const [open, setOpen] = useState(false);
  const [courses, setCourses] = useState([]);
  const [messages, setMessages] = useState([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    getAllCourses({ publicRequest: true }).then(setCourses).catch(() => setCourses([]));
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  const sendMessage = () => {
    const text = input.trim();
    if (!text) return;

    setMessages((prev) => [
      ...prev,
      { id: Date.now(), from: 'user', text, time: new Date() },
      { id: Date.now() + 1, from: 'bot', text: buildResponse(text, courses), time: new Date() }
    ]);
    setInput('');
  };

  return (
    <>
      {open && (
        <div className="position-fixed bottom-0 end-0 m-3 bg-white border rounded shadow" style={{ width: 360, maxWidth: 'calc(100vw - 24px)', zIndex: 1050 }}>
          <div className="d-flex justify-content-between align-items-center p-3 border-bottom">
            <strong>EduBot</strong>
            <button type="button" className="btn-close" aria-label="Close" onClick={() => setOpen(false)} />
          </div>
          <div className="p-3" style={{ height: 360, overflowY: 'auto' }}>
            {messages.map((msg) => <MessageBubble key={msg.id} msg={msg} />)}
            <div ref={bottomRef} />
          </div>
          <div className="d-flex gap-2 p-3 border-top">
            <input
              className="form-control"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => event.key === 'Enter' && sendMessage()}
              placeholder="Ask about courses"
            />
            <button type="button" className="btn btn-primary" onClick={sendMessage}>Send</button>
          </div>
        </div>
      )}
      <button type="button" className="btn btn-primary rounded-circle position-fixed bottom-0 end-0 m-3" style={{ width: 56, height: 56, zIndex: 1049 }} onClick={() => setOpen((value) => !value)}>
        ?
      </button>
    </>
  );
}
