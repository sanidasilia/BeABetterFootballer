import { useEffect, useState } from 'react';
import { Brain, BookOpen, CheckCircle, Video, Trash2 } from 'lucide-react';
import { getAll, save, remove } from '../../db';
import type { Row } from '../../db';
import '../../styles/wellness.css';

type Mode = 'iq' | 'tactics' | 'positions' | 'quizzes' | 'videos';
type Lesson = Row & { title: string; category: string; position: string; content: string; completed?: boolean };
type Question = Row & { lessonId: string; prompt: string; options: string[]; answer: number; explanation: string };
type Attempt = Row & { lessonId: string; date: string; score: number; total: number; wrongIds: string[]; finishedAt: string };
type Q = [string, string[], number, string];
type Definition = [string, string, string, string, string, Q[]];

const content: Definition[] = [
  ['01', 'IQ', 'All', 'Scanning & Awareness',
    'Scan before receiving. Identify pressure, teammates and forward space. Update your information as the ball travels.', [
    ['When should you check behind you?', ['Only after receiving', 'Before receiving', 'Only when running'], 1, 'Early information helps you prepare your first touch.'],
    ['A defender is closing from behind. What helps?', ['An informed first touch away from pressure', 'Turning blindly', 'Ignoring pressure'], 0, 'Use the information from your shoulder check.']
  ]],
  ['02', 'IQ', 'All', 'Body Orientation',
    'Use an open body position when appropriate to receive and see multiple passing options. Protect the ball when pressure prevents turning.', [
    ['You have space to turn. Which position helps?', ['Closed stance', 'Facing only the passer', 'Half-turned stance'], 2, 'A half-turned stance can support forward play.'],
    ['A defender is tight behind you. Best option?', ['Force every turn', 'Protect and combine', 'Stop moving'], 1, 'A simple combination can escape pressure.']
  ]],
  ['03', 'IQ', 'All', 'Decision Making',
    'Assess risk, time, available support and space. Play quickly when the solution is clear rather than rushing every possession.', [
    ['A forward passing lane is blocked. What now?', ['Recycle possession', 'Force the pass', 'Always shoot'], 0, 'Retaining possession can create a better opening.'],
    ['A teammate has space behind the defence. The lane is open. What is valuable?', ['Delay unnecessarily', 'A backward pass every time', 'A timely forward pass'], 2, 'Exploit the opportunity before it closes.']
  ]],
  ['04', 'IQ', 'All', 'First Touch & Tempo',
    'Choose your first touch according to pressure and your next action. Control the tempo through purposeful touches and passing.', [
    ['Your next pass is to the left and space is available. Where should your touch prepare you?', ['Toward the passing option', 'Always backwards', 'Into pressure'], 0, 'The first touch can prepare the next action.'],
    ['When is one-touch play useful?', ['Every time', 'When information and options are clear', 'Only near goal'], 1, 'One-touch passing needs awareness and a suitable situation.']
  ]],
  ['05', 'Tactics', 'All', 'Playing Between the Lines',
    'Find pockets between midfield and defence. Move out of defensive cover shadows and adjust your angle as the ball moves.', [
    ['A defender blocks the passing lane to you. What helps?', ['Remain stationary', 'Hide behind the defender', 'Change your receiving angle'], 2, 'Movement can reopen the passing lane.'],
    ['Where can you receive between the lines?', ['In an available pocket behind midfield', 'Always beside the goalkeeper', 'Only on the touchline'], 0, 'These pockets can connect midfield and attack.']
  ]],
  ['06', 'Tactics', 'All', 'Attacking Transitions',
    'After winning possession, assess forward options, opponent organisation and supporting runs. Attack quickly when the opportunity is clear.', [
    ['You regain possession against an exposed defence. What should you assess first?', ['Only backwards options', 'Forward space and supporting runs', 'The scoreboard'], 1, 'Early assessment reveals counterattacking opportunities.'],
    ['There is no safe forward option. What is reasonable?', ['Secure possession', 'Force a blind pass', 'Stop playing'], 0, 'Not every regain requires an immediate risky attack.']
  ]],
  ['07', 'Tactics', 'All', 'Pressing & Defensive Shape',
    'Recognise pressing triggers within the team plan. Coordinate pressure, cover and passing-lane protection with teammates.', [
    ['A teammate presses the ball. What can you provide?', ['Random movement', 'Leave your position every time', 'Cover and passing-lane protection'], 2, 'Supporting pressure reduces escape options.'],
    ['The opponent receives a difficult pass. What might this create?', ['A pressing opportunity', 'An automatic foul', 'A guaranteed turnover'], 0, 'A difficult reception can be a trigger if team support exists.']
  ]],
  ['08', 'Tactics', 'All', 'Defensive Transitions',
    'After losing possession, recognise whether immediate pressure is supported. Otherwise recover into the team structure and protect central space.', [
    ['You lose the ball and teammates are far away. What matters?', ['Press alone regardless', 'Recover and protect space', 'Remain forward'], 1, 'Unsupported pressure can expose the team.'],
    ['Which space is often important to protect during transition?', ['The bench area', 'Only the corner flag', 'The central route toward goal'], 2, 'Central protection can limit direct progression.']
  ]],
  ['09', 'Position', 'CAM', 'Creating as a Number 10',
    'Receive between lines, connect teammates, create chances and make well-timed runs. Scan before receiving and vary your movement.', [
    ['The striker drops toward the ball. What could you do?', ['Attack available space behind', 'Follow the striker everywhere', 'Stay permanently still'], 0, 'Complementary movement can stretch defenders.'],
    ['A winger runs behind the defence and the passing lane is clear. What helps?', ['Wait until the run ends', 'A well-timed through pass', 'Ignore the run'], 1, 'Timing improves the chance of exploiting space.']
  ]],
  ['10', 'Position', 'CAM', 'Movement in the Final Third',
    'Observe defensive lines, support combinations and arrive in scoring areas with good timing rather than occupying the same space as teammates.', [
    ['The striker occupies the near-post space. What can you consider?', ['Occupy exactly the same space', 'Leave the attack', 'Arrive in a free cutback area'], 2, 'Different attacking positions can create multiple options.'],
    ['A teammate is about to cross. What should you assess?', ['Space, defenders and timing', 'Only the ball', 'Only your strongest foot'], 0, 'Good movement depends on the surrounding situation.']
  ]],
  ['11', 'Position', 'CM', 'Playing as a Number 8',
    'Connect defensive and attacking units. Support progression, make complementary runs and maintain balance when teammates advance.', [
    ['Your full-back advances and leaves space. What should you consider?', ['Ignore the space', 'Providing balance or cover', 'Always sprint forward'], 1, 'Midfield support can protect against transitions.'],
    ['Your teammate is under pressure. How can you help?', ['Hide behind an opponent', 'Move farther away without purpose', 'Offer a useful passing angle'], 2, 'A supporting angle provides an outlet.']
  ]],
  ['12', 'Position', 'CDM', 'Playing as a Number 6',
    'Protect central space, support build-up and manage risk. Scan for pressure before receiving close to your own goal.', [
    ['You receive facing your own goal under pressure. What helps?', ['A safe supporting pass when available', 'Force a blind turn', 'Dribble toward pressure'], 0, 'Manage risk according to pressure and available support.'],
    ['A centre-back steps forward to press. What should you assess?', ['Only attacking runs', 'The space behind and required cover', 'The opposite goal'], 1, 'Coordinated cover helps maintain defensive balance.']
  ]]
];

async function seed() {
  const [lessons, questions] = await Promise.all([getAll('lessons'), getAll('quizQuestions')]);
  const ids = new Set(lessons.map(l => l.id)), qids = new Set(questions.map(q => q.id));

  for (const [id, category, position, title, contentText, qs] of content) {
    const lessonId = `academy-${id}`;
    if (!ids.has(lessonId)) await save('lessons', { id: lessonId, category, position, title, content: contentText, completed: false });
    for (const [i, [prompt, options, answer, explanation]] of qs.entries()) {
      const qid = `${lessonId}-${i + 1}`;
      if (!qids.has(qid)) await save('quizQuestions', { id: qid, lessonId, prompt, options, answer, explanation });
    }
  }
}

const titles = { iq: 'Football IQ', tactics: 'Tactical Lessons', positions: 'Position Development', quizzes: 'Football Quizzes', videos: 'Video Library' };
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

export default function FootballAcademy({ mode }: { mode: Mode }) {
  return <Academy key={mode} mode={mode} />;
}

function Academy({ mode }: { mode: Mode }) {
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [videos, setVideos] = useState<Row[]>([]);
  const [topic, setTopic] = useState('all');
  const [position, setPosition] = useState('all');
  const [retryIds, setRetryIds] = useState<string[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [index, setIndex] = useState(0);
  const [finished, setFinished] = useState(false);
  const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    const [l, q, a, v] = await Promise.all([
      getAll<Lesson>('lessons'), getAll<Question>('quizQuestions'),
      getAll<Attempt>('quizAttempts'), getAll('media')
    ]);
    setLessons(l.filter(x => x.id.startsWith('academy-')));
    setQuestions(q.filter(x => x.id.startsWith('academy-')));
    setAttempts(a.filter(x => typeof x.finishedAt === 'string').sort((a, b) => b.finishedAt.localeCompare(a.finishedAt)));
    setVideos(v.filter(x => x.category === 'academy'));
  };

  useEffect(() => { seed().then(load).catch(e => setError(String(e))); }, []);

  const complete = async (l: Lesson) => {
    try { await save('lessons', { ...l, completed: !l.completed }); await load(); }
    catch (e) { setError(String(e)); }
  };

  const start = (id = topic, retry: string[] = []) => {
    setTopic(id); setRetryIds(retry); setIndex(0); setAnswers({}); setFinished(false);
  };

  const quiz = questions.filter(q => retryIds.length ? retryIds.includes(q.id) : topic === 'all' || q.lessonId === topic);
  const current = quiz[index];
  const score = quiz.filter(q => answers[q.id] === q.answer).length;
  const answered = current && answers[current.id] !== undefined;
  const completed = lessons.filter(l => l.completed).length;
  const visible = lessons.filter(l => l.category === ({ iq: 'IQ', tactics: 'Tactics', positions: 'Position' } as Record<string, string>)[mode]
    && (position === 'all' || l.position === position));

  const next = async () => {
    if (!answered || busy) return;
    if (index < quiz.length - 1) { setIndex(index + 1); return; }
    try {
      setBusy(true);
      await save('quizAttempts', { id: crypto.randomUUID(), date: today(), lessonId: topic,
        score, total: quiz.length, finishedAt: new Date().toISOString(),
        wrongIds: quiz.filter(q => answers[q.id] !== q.answer).map(q => q.id) });
      setFinished(true); await load();
    } catch (e) { setError(String(e)); }
    finally { setBusy(false); }
  };

  const addVideo = async () => {
    try {
      if (!/^https?:\/\//i.test(url) || !title.trim()) throw new Error('Enter a title and valid HTTP/HTTPS URL.');
      await save('media', { id: crypto.randomUUID(), category: 'academy', title: title.trim(), url, date: today() });
      setTitle(''); setUrl(''); await load();
    } catch (e) { setError(String(e)); }
  };

  return (
    <div className="wellness-page">
      <h1 className="page-title"><Brain size={24} /> {titles[mode]}</h1>
      <div className="metric-grid">
        <div className="metric-card"><span className="muted">Lessons Completed</span><strong>{completed}/{lessons.length}</strong></div>
        <div className="metric-card"><span className="muted">Quiz Attempts</span><strong>{attempts.length}</strong></div>
        <div className="metric-card"><span className="muted">Latest Quiz</span><strong>{attempts[0] ? `${Math.round(attempts[0].score / attempts[0].total * 100)}%` : '—'}</strong></div>
      </div>
      {error && <p role="alert">{error}</p>}

      {['iq', 'tactics', 'positions'].includes(mode) && <>
        {mode === 'positions' && <div className="panel">
          <select value={position} onChange={e => setPosition(e.target.value)}>
            <option value="all">All Positions</option><option value="CAM">CAM · 10</option>
            <option value="CM">CM · 8</option><option value="CDM">CDM · 6</option>
          </select>
        </div>}
        {visible.map(l => <section className="panel" key={l.id}>
          <div className="section-header"><h3><BookOpen size={18} /> {l.title}</h3>
            {l.completed && <CheckCircle size={20} color="var(--primary)" />}</div>
          <div className="tags"><span className="tag">{l.position}</span></div>
          <p>{l.content}</p>
          <button className={`btn ${l.completed ? '' : 'btn-primary'}`} onClick={() => complete(l)}>
            {l.completed ? 'Mark Unread' : 'Complete Lesson'}
          </button>
        </section>)}
      </>}

      {mode === 'quizzes' && <>
        <section className="panel">
          <h3>Choose Topic</h3>
          <select value={topic} onChange={e => start(e.target.value)}>
            <option value="all">All Topics</option>
            {lessons.map(l => <option key={l.id} value={l.id}>{l.title}</option>)}
          </select>
        </section>

        <section className="panel">
          {finished ? <>
            <h2>{score}/{quiz.length} Correct</h2>
            <p>{Math.round(score / quiz.length * 100)}% · Quiz Completed</p>
            <div className="settings-actions">
              <button className="btn btn-primary" onClick={() => start()}>Restart</button>
              {score < quiz.length && <button className="btn" onClick={() => start(topic, quiz.filter(q => answers[q.id] !== q.answer).map(q => q.id))}>Retry Mistakes</button>}
            </div>
          </> : current ? <>
            <span className="muted">Question {index + 1} of {quiz.length} · {score} correct</span>
            <progress value={index + Number(!!answered)} max={quiz.length} style={{ width: '100%', accentColor: 'var(--primary)' }} />
            <h2 style={{ fontSize: 18 }}>{current.prompt}</h2>
            <div style={{ display: 'grid', gap: 8 }}>
              {current.options.map((o, i) => <button key={i} disabled={!!answered}
                className={`btn ${answers[current.id] === i ? 'btn-primary' : ''}`}
                onClick={() => setAnswers(a => ({ ...a, [current.id]: i }))}>{o}</button>)}
            </div>
            {answered && <>
              <h3 style={{ marginTop: 16, color: answers[current.id] === current.answer ? 'var(--primary)' : 'var(--warning)' }}>
                {answers[current.id] === current.answer ? 'Correct!' : `Correct answer: ${current.options[current.answer]}`}
              </h3>
              <p>{current.explanation}</p>
              <button className="btn btn-primary" disabled={busy} onClick={next}>{index === quiz.length - 1 ? 'Finish Quiz' : 'Next Question'}</button>
            </>}
          </> : <p className="muted">No questions available.</p>}
        </section>

        <section className="panel">
          <h3>Quiz History</h3>
          {attempts.map(a => <div className="wellness-entry" key={a.id}>
            <div><strong>{a.score}/{a.total} · {Math.round(a.score / a.total * 100)}%</strong>
              <p className="muted">{a.date} · {lessons.find(l => l.id === a.lessonId)?.title || 'All Topics'}</p></div>
            {!!a.wrongIds.length && <button className="btn" onClick={() => start(a.lessonId, a.wrongIds)}>Retry Mistakes</button>}
          </div>)}
        </section>
      </>}

      {mode === 'videos' && <>
        <form className="panel" onSubmit={e => { e.preventDefault(); void addVideo(); }}>
          <h3><Video size={18} /> Add Educational Video</h3>
          <div className="wellness-grid">
            <label>Title<input required value={title} onChange={e => setTitle(e.target.value)} /></label>
            <label>Video URL<input required type="url" value={url} onChange={e => setUrl(e.target.value)} /></label>
          </div>
          <button className="btn btn-primary" style={{ marginTop: 12 }}>Save Video</button>
        </form>
        {videos.map(v => <section className="panel section-header" key={v.id}>
          <div><h3><Video size={18} /> {String(v.title)}</h3>
            <a className="btn" href={String(v.url)} target="_blank" rel="noopener noreferrer">Watch Video</a></div>
          <button className="icon-btn" aria-label="Delete video" onClick={async () => {
            if (confirm('Delete video?')) { await remove('media', v.id); await load(); }
          }}><Trash2 size={17} /></button>
        </section>)}
      </>}
    </div>
  );
}