
// =====================================
// ZYLENIQ - COMPLETE JAVASCRIPT
// =====================================

// =====================================
// DATA
// =====================================

let homework = JSON.parse(localStorage.getItem('homework')) || [];
let exams = JSON.parse(localStorage.getItem('exams')) || [];
let notes = JSON.parse(localStorage.getItem('notes')) || [];
let flashcards = JSON.parse(localStorage.getItem('flashcards')) || [];

const defaultSubjects = [
  'Mathematics', 'English', 'Greek', 'History', 'Physics',
  'Chemistry', 'Biology', 'Geography', 'Computer Science',
  'Literature'
];

let subjects = JSON.parse(localStorage.getItem('subjects'));

if (!Array.isArray(subjects)) {
  subjects = [...defaultSubjects];
  localStorage.setItem('subjects', JSON.stringify(subjects));
}

// Upgrade older saved data
homework.forEach(item => {
  if (!item.priority) item.priority = 'Medium';
  if (!item.description) item.description = '';
  if (typeof item.completed !== 'boolean') item.completed = false;
});

exams.forEach(item => {
  if (!item.priority) item.priority = 'Medium';
});

// Give older notes IDs and dates if needed
notes.forEach(note => {
  if (!note.id) note.id = Date.now() + Math.random();
  if (!note.createdAt) note.createdAt = new Date().toISOString();
});

// Give older flashcards IDs and dates if needed
flashcards.forEach(card => {
  if (!card.id) card.id = Date.now() + Math.random();
  if (!card.createdAt) card.createdAt = new Date().toISOString();
});

let calendarDate = new Date();
calendarDate.setHours(0, 0, 0, 0);
calendarDate.setDate(1);

let calendarMode = 'month';
let selectedDate = getDateString(new Date());
let editingNoteId = null;

// Flashcard study state
let currentFlashcardIndex = 0;
let flashcardIsFlipped = false;

// =====================================
// DATE HELPERS
// =====================================

function getDateString(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0')
  ].join('-');
}

function isValidDate(dateString) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateString);
  if (!match) return false;

  const date = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3])
  );

  return (
    date.getFullYear() === Number(match[1]) &&
    date.getMonth() === Number(match[2]) - 1 &&
    date.getDate() === Number(match[3])
  );
}

function getDaysUntil(dateString) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const examDate = new Date(dateString + 'T00:00:00');

  return Math.round((examDate - today) / 86400000);
}

function getCountdownText(dateString) {
  const days = getDaysUntil(dateString);

  if (days < 0) return 'Past exam';
  if (days === 0) return 'Today!';
  if (days === 1) return 'Tomorrow';

  return days + ' days remaining';
}

// =====================================
// SUBJECTS
// =====================================

function addSubject() {
  const input = document.getElementById('newSubjectInput');
  const name = input.value.trim();

  if (!name) {
    alert('Enter a subject name.');
    return;
  }

  if (subjects.some(s => s.toLowerCase() === name.toLowerCase())) {
    alert('This subject already exists.');
    return;
  }

  subjects.push(name);
  input.value = '';
  updateSubjects();
}

function deleteSubject(name) {
  if (!confirm('Delete this subject? Existing assignments, exams, notes and flashcards will remain.')) {
    return;
  }

  subjects = subjects.filter(s => s !== name);
  updateSubjects();
}

function updateSubjects() {
  localStorage.setItem('subjects', JSON.stringify(subjects));

  const list = document.getElementById('subjectList');
  const dropdown = document.getElementById('subjectInput');
  const examDropdown = document.getElementById('examSubjectInput');
  const editDropdown = document.getElementById('editSubject');

  list.innerHTML = '';
  dropdown.innerHTML = '';
  examDropdown.innerHTML = '';

  if (editDropdown) {
    editDropdown.innerHTML = '';
  }

  subjects.forEach(subject => {
    const option = document.createElement('option');
    option.value = subject;
    option.textContent = subject;
    dropdown.appendChild(option);

    const examOption = document.createElement('option');
    examOption.value = subject;
    examOption.textContent = subject;
    examDropdown.appendChild(examOption);

    if (editDropdown) {
      const editOption = document.createElement('option');
      editOption.value = subject;
      editOption.textContent = subject;
      editDropdown.appendChild(editOption);
    }

    const item = document.createElement('div');
    item.className = 'subject-item';

    const nameElement = document.createElement('span');
    nameElement.textContent = subject;

    const button = document.createElement('button');
    button.textContent = 'Delete';
    button.onclick = () => deleteSubject(subject);

    item.append(nameElement, button);
    list.appendChild(item);
  });

  document.getElementById('subjectCount').textContent = subjects.length;

  populateNoteSubjectDropdown();
  populateFlashcardSubjectDropdown();
}

// =====================================
// HOMEWORK - ADD
// =====================================

function addHomework() {
  const task = document.getElementById('taskInput').value.trim();
  const subject = document.getElementById('subjectInput').value;
  const date = document.getElementById('dateInput').value;
  const priority = document.getElementById('priorityInput').value;
  const description = document.getElementById('descriptionInput').value.trim();

  if (!task || !date || !subject) {
    alert('Please complete the assignment name, subject and date.');
    return;
  }

  if (!isValidDate(date)) {
    alert('Please enter a valid date.');
    return;
  }

  homework.push({
    task,
    subject,
    date,
    priority,
    description,
    completed: false
  });

  document.getElementById('taskInput').value = '';
  document.getElementById('dateInput').value = '';
  document.getElementById('descriptionInput').value = '';
  document.getElementById('priorityInput').value = 'Medium';

  updateHomework();
}

// =====================================
// HOMEWORK - COMPLETE / UNDO
// =====================================

function updateHomeworkStatus(item) {
  item.completed = !item.completed;
  updateHomework();
}

// =====================================
// EDIT WINDOW - OPEN
// =====================================

function openEditModal(type, item) {
  const modal = document.getElementById('editModal');

  if (!modal) {
    alert('The edit window could not be found. Check the HTML panel.');
    return;
  }

  const items = type === 'homework' ? homework : exams;
  const index = items.indexOf(item);

  if (index === -1) return;

  updateSubjects();

  document.getElementById('editId').value = index;
  document.getElementById('editType').value = type;

  document.getElementById('editName').value =
    type === 'homework' ? item.task : item.name;

  document.getElementById('editSubject').value = item.subject;
  document.getElementById('editDate').value = item.date;
  document.getElementById('editPriority').value = item.priority || 'Medium';

  modal.classList.remove('hidden');
}

function editHomework(item) {
  openEditModal('homework', item);
}

function editExam(exam) {
  openEditModal('exam', exam);
}

// =====================================
// EDIT WINDOW - CLOSE
// =====================================

function closeEditModal() {
  const modal = document.getElementById('editModal');

  if (modal) {
    modal.classList.add('hidden');
  }
}

// =====================================
// EDIT WINDOW - SAVE
// =====================================

document.getElementById('editForm').addEventListener('submit', function(event) {
  event.preventDefault();

  const index = Number(document.getElementById('editId').value);
  const type = document.getElementById('editType').value;

  const name = document.getElementById('editName').value.trim();
  const subject = document.getElementById('editSubject').value;
  const date = document.getElementById('editDate').value;
  const priority = document.getElementById('editPriority').value;

  if (!name || !subject || !date) {
    alert('Please complete all fields.');
    return;
  }

  if (!isValidDate(date)) {
    alert('Please enter a valid date.');
    return;
  }

  if (!['Low', 'Medium', 'High'].includes(priority)) {
    alert('Please select a valid priority.');
    return;
  }

  if (!subjects.includes(subject)) {
    alert('Please select an existing subject.');
    return;
  }

  if (type === 'homework') {
    const item = homework[index];
    if (!item) return;

    item.task = name;
    item.subject = subject;
    item.date = date;
    item.priority = priority;

    updateHomework();
  } else if (type === 'exam') {
    const exam = exams[index];
    if (!exam) return;

    exam.name = name;
    exam.subject = subject;
    exam.date = date;
    exam.priority = priority;

    updateExams();
  }

  closeEditModal();
});

document.getElementById('editModal').addEventListener('click', function(event) {
  if (event.target === this) {
    closeEditModal();
  }
});

// =====================================
// HOMEWORK - DELETE
// =====================================

function deleteHomework(item) {
  if (!confirm('Are you sure you want to delete this assignment?')) return;

  homework = homework.filter(task => task !== item);
  updateHomework();
}

// =====================================
// HOMEWORK - DISPLAY
// =====================================

function updateHomework() {
  localStorage.setItem('homework', JSON.stringify(homework));

  const list = document.getElementById('homeworkList');

  const pending = homework.filter(item => !item.completed);
  const completed = homework.filter(item => item.completed);

  document.getElementById('pendingCount').textContent = pending.length;
  document.getElementById('completedCount').textContent = completed.length;

  const todayString = getDateString(new Date());

  const dueToday = homework.filter(
    item => !item.completed && item.date === todayString
  );

  document.getElementById('dueTodayCount').textContent = dueToday.length;

  const overdue = homework.filter(
    item => !item.completed && item.date < todayString
  );

  document.getElementById('overdueCount').textContent = overdue.length;

  const search = (
    document.getElementById('homeworkSearch')?.value || ''
  ).trim().toLowerCase();

  const status = document.getElementById('statusFilter')?.value || 'All';
  const priorityFilter =
    document.getElementById('priorityFilter')?.value || 'All';

  const filtered = homework.filter(item => {
    const matchesSearch =
      item.task.toLowerCase().includes(search) ||
      item.subject.toLowerCase().includes(search) ||
      (item.description || '').toLowerCase().includes(search);

    const matchesStatus =
      status === 'All' ||
      (status === 'Pending' && !item.completed) ||
      (status === 'Completed' && item.completed);

    const matchesPriority =
      priorityFilter === 'All' ||
      (item.priority || 'Medium') === priorityFilter;

    return matchesSearch && matchesStatus && matchesPriority;
  });

  filtered.sort((a, b) => {
    if (a.completed !== b.completed) {
      return Number(a.completed) - Number(b.completed);
    }

    return a.date.localeCompare(b.date);
  });

  list.innerHTML = '';

  if (filtered.length === 0) {
    list.textContent = homework.length === 0
      ? 'No assignments yet. Add your first one above!'
      : 'No assignments match your filters.';
  }

  filtered.forEach(item => {
    const div = document.createElement('div');
    div.className = 'homework-item';

    if (item.completed) div.classList.add('completed');

    const title = document.createElement('h3');
    title.textContent = item.task;

    const details = document.createElement('p');
    details.textContent = item.subject + ' | Due: ' + item.date;

    const safePriority = ['Low', 'Medium', 'High'].includes(item.priority)
      ? item.priority
      : 'Medium';

    const priority = document.createElement('span');
    priority.className =
      'priority-label priority-' + safePriority.toLowerCase();
    priority.textContent = safePriority + ' Priority';

    const description = document.createElement('p');
    description.textContent = item.description || '';

    const completeButton = document.createElement('button');
    completeButton.textContent = item.completed ? 'Undo' : 'Complete';
    completeButton.onclick = () => updateHomeworkStatus(item);

    const editButton = document.createElement('button');
    editButton.textContent = 'Edit';
    editButton.className = 'edit-button';
    editButton.onclick = () => editHomework(item);

    const deleteButton = document.createElement('button');
    deleteButton.textContent = 'Delete';
    deleteButton.className = 'delete-button';
    deleteButton.onclick = () => deleteHomework(item);

    div.append(
      title, details, priority, description,
      completeButton, editButton, deleteButton
    );

    list.appendChild(div);
  });

  updateCalendar();
  updateUpcoming();
  updateDueToday();
}

// =====================================
// NOTES - SUBJECT DROPDOWN
// =====================================

function populateNoteSubjectDropdown() {
  const dropdown = document.getElementById('noteSubjectInput');

  if (!dropdown) return;

  const previousValue = dropdown.value;

  dropdown.innerHTML = '';

  const placeholder = document.createElement('option');
  placeholder.value = '';
  placeholder.textContent = 'Select a subject';
  dropdown.appendChild(placeholder);

  subjects.forEach(subject => {
    const option = document.createElement('option');
    option.value = subject;
    option.textContent = subject;
    dropdown.appendChild(option);
  });

  if (subjects.includes(previousValue)) {
    dropdown.value = previousValue;
  }
}

// =====================================
// NOTES - ADD / SAVE / EDIT
// =====================================

function addNote() {
  const title = document.getElementById('noteTitleInput').value.trim();
  const subject = document.getElementById('noteSubjectInput').value;
  const content = document.getElementById('noteContentInput').value.trim();

  if (!title || !subject || !content) {
    alert('Please complete the note title, subject and content.');
    return;
  }

  if (!subjects.includes(subject)) {
    alert('Please select an existing subject.');
    return;
  }

  if (editingNoteId !== null) {
    const note = notes.find(item => item.id === editingNoteId);

    if (note) {
      note.title = title;
      note.subject = subject;
      note.content = content;
      note.updatedAt = new Date().toISOString();
    }

    editingNoteId = null;
  } else {
    notes.push({
      id: Date.now() + Math.random(),
      title,
      subject,
      content,
      createdAt: new Date().toISOString()
    });
  }

  clearNoteForm();
  updateNotes();
}

function clearNoteForm() {
  document.getElementById('noteTitleInput').value = '';
  document.getElementById('noteSubjectInput').value = '';
  document.getElementById('noteContentInput').value = '';

  const button = document.querySelector('.notes-form button');

  if (button) {
    button.textContent = '+ Save Note';
  }

  editingNoteId = null;
}

// =====================================
// NOTES - DISPLAY
// =====================================

function updateNotes() {
  localStorage.setItem('notes', JSON.stringify(notes));

  const list = document.getElementById('notesList');

  if (!list) return;

  list.innerHTML = '';

  if (notes.length === 0) {
    list.textContent = 'No notes yet. Create your first note above!';
    return;
  }

  const sortedNotes = [...notes].sort((a, b) =>
    new Date(b.updatedAt || b.createdAt || 0) -
    new Date(a.updatedAt || a.createdAt || 0)
  );

  sortedNotes.forEach(note => {
    const card = document.createElement('div');
    card.className = 'content-card note-card';

    const title = document.createElement('h3');
    title.textContent = note.title;

    const subject = document.createElement('p');
    subject.textContent = note.subject;

    const content = document.createElement('p');
    content.textContent = note.content;
    content.style.whiteSpace = 'pre-wrap';

    const editButton = document.createElement('button');
    editButton.textContent = 'Edit';
    editButton.className = 'edit-button';
    editButton.onclick = () => editNote(note.id);

    const deleteButton = document.createElement('button');
    deleteButton.textContent = 'Delete';
    deleteButton.className = 'delete-button';
    deleteButton.onclick = () => deleteNote(note.id);

    card.append(title, subject, content, editButton, deleteButton);
    list.appendChild(card);
  });
}

// =====================================
// NOTES - EDIT
// =====================================

function editNote(id) {
  const note = notes.find(item => item.id === id);

  if (!note) return;

  document.getElementById('noteTitleInput').value = note.title;
  document.getElementById('noteSubjectInput').value = note.subject;
  document.getElementById('noteContentInput').value = note.content;

  editingNoteId = id;

  const button = document.querySelector('.notes-form button');

  if (button) {
    button.textContent = 'Save Changes';
  }

  document.getElementById('noteTitleInput').scrollIntoView({
    behavior: 'smooth',
    block: 'center'
  });
}

// =====================================
// NOTES - DELETE
// =====================================

function deleteNote(id) {
  if (!confirm('Are you sure you want to delete this note?')) {
    return;
  }

  notes = notes.filter(note => note.id !== id);

  if (editingNoteId === id) {
    clearNoteForm();
  }

  updateNotes();
}

// =====================================
// FLASHCARDS - SUBJECT DROPDOWN
// =====================================

function populateFlashcardSubjectDropdown() {
  const dropdown = document.getElementById('flashcardSubject');

  if (!dropdown) return;

  const previousValue = dropdown.value;

  dropdown.innerHTML = '';

  const placeholder = document.createElement('option');
  placeholder.value = '';
  placeholder.textContent = 'Select a subject';
  dropdown.appendChild(placeholder);

  subjects.forEach(subject => {
    const option = document.createElement('option');
    option.value = subject;
    option.textContent = subject;
    dropdown.appendChild(option);
  });

  if (subjects.includes(previousValue)) {
    dropdown.value = previousValue;
  }
}

// =====================================
// FLASHCARDS - ADD
// =====================================

function addFlashcard() {
  const question = document
    .getElementById('flashcardQuestion')
    .value.trim();

  const answer = document
    .getElementById('flashcardAnswer')
    .value.trim();

  const subject = document
    .getElementById('flashcardSubject')
    .value;

  if (!question || !answer || !subject) {
    alert('Please complete the question, answer and subject.');
    return;
  }

  if (!subjects.includes(subject)) {
    alert('Please select an existing subject.');
    return;
  }

  const card = {
    id: Date.now() + Math.random(),
    question,
    answer,
    subject,
    createdAt: new Date().toISOString()
  };

  flashcards.push(card);

  document.getElementById('flashcardQuestion').value = '';
  document.getElementById('flashcardAnswer').value = '';
  document.getElementById('flashcardSubject').value = '';

  currentFlashcardIndex = flashcards.length - 1;
  flashcardIsFlipped = false;

  updateFlashcards();
}

// =====================================
// FLASHCARDS - DISPLAY AND SAVE
// =====================================

function updateFlashcards() {
  localStorage.setItem('flashcards', JSON.stringify(flashcards));

  const list = document.getElementById('flashcardsList');

  if (!list) return;

  list.innerHTML = '';

  if (flashcards.length === 0) {
    list.textContent = 'No flashcards yet. Create your first one above!';
  } else {
    flashcards.forEach((card, index) => {
      const item = document.createElement('div');
      item.className = 'flashcard-list-item';

      const question = document.createElement('h3');
      question.textContent = card.question;

      const subject = document.createElement('span');
      subject.className = 'flashcard-subject';
      subject.textContent = card.subject;

      const answerPreview = document.createElement('p');
      answerPreview.textContent =
        card.answer.length > 110
          ? card.answer.slice(0, 110) + '...'
          : card.answer;

      const studyButton = document.createElement('button');
      studyButton.type = 'button';
      studyButton.textContent = 'Study';
      studyButton.onclick = () => studyFlashcard(index);

      const deleteButton = document.createElement('button');
      deleteButton.type = 'button';
      deleteButton.textContent = 'Delete';
      deleteButton.onclick = () => deleteFlashcard(card.id);

      item.append(
        question,
        subject,
        answerPreview,
        studyButton,
        deleteButton
      );

      list.appendChild(item);
    });
  }

  if (currentFlashcardIndex >= flashcards.length) {
    currentFlashcardIndex = Math.max(0, flashcards.length - 1);
  }

  renderCurrentFlashcard();
}

// =====================================
// FLASHCARDS - STUDY DISPLAY
// =====================================

function renderCurrentFlashcard() {
  const face = document.getElementById('flashcardFace');
  const label = document.getElementById('flashcardSideLabel');
  const instruction = document.getElementById('flashcardInstruction');
  const position = document.getElementById('flashcardPosition');
  const display = document.getElementById('flashcardDisplay');
  const flipButton = document.getElementById('flipFlashcard');

  if (!face || !label || !instruction || !position || !display || !flipButton) {
    return;
  }

  if (flashcards.length === 0) {
    face.textContent = 'Your flashcards will appear here.';
    label.textContent = 'QUESTION';
    instruction.textContent = 'Create a card to start studying.';
    position.textContent = '0 / 0';
    flipButton.textContent = 'Reveal Answer';
    display.classList.remove('flipped');
    display.setAttribute('aria-pressed', 'false');
    return;
  }

  const card = flashcards[currentFlashcardIndex];

  if (!card) return;

  if (flashcardIsFlipped) {
    face.textContent = card.answer;
    label.textContent = 'ANSWER';
    instruction.textContent = 'Click the card or button to see the question again.';
    flipButton.textContent = 'Show Question';
  } else {
    face.textContent = card.question;
    label.textContent = 'QUESTION';
    instruction.textContent = 'Click the card or Reveal Answer to check your answer.';
    flipButton.textContent = 'Reveal Answer';
  }

  position.textContent =
    (currentFlashcardIndex + 1) + ' / ' + flashcards.length;

  display.classList.toggle('flipped', flashcardIsFlipped);
  display.setAttribute(
    'aria-pressed',
    flashcardIsFlipped ? 'true' : 'false'
  );

  display.setAttribute(
    'aria-label',
    flashcardIsFlipped
      ? 'Flashcard answer. Click to show the question.'
      : 'Flashcard question. Click to reveal the answer.'
  );
}

// =====================================
// FLASHCARDS - FLIP
// =====================================

function flipFlashcard() {
  if (flashcards.length === 0) return;

  flashcardIsFlipped = !flashcardIsFlipped;
  renderCurrentFlashcard();
}

// =====================================
// FLASHCARDS - PREVIOUS / NEXT
// =====================================

function previousFlashcard() {
  if (flashcards.length === 0) return;

  currentFlashcardIndex =
    (currentFlashcardIndex - 1 + flashcards.length) %
    flashcards.length;

  flashcardIsFlipped = false;
  renderCurrentFlashcard();
}

function nextFlashcard() {
  if (flashcards.length === 0) return;

  currentFlashcardIndex =
    (currentFlashcardIndex + 1) % flashcards.length;

  flashcardIsFlipped = false;
  renderCurrentFlashcard();
}

// =====================================
// FLASHCARDS - STUDY SELECTED CARD
// =====================================

function studyFlashcard(index) {
  if (index < 0 || index >= flashcards.length) return;

  currentFlashcardIndex = index;
  flashcardIsFlipped = false;

  renderCurrentFlashcard();

  document.getElementById('flashcardDisplay').scrollIntoView({
    behavior: 'smooth',
    block: 'center'
  });
}

// =====================================
// FLASHCARDS - DELETE
// =====================================

function deleteFlashcard(id) {
  if (!confirm('Are you sure you want to delete this flashcard?')) {
    return;
  }

  const deletedIndex = flashcards.findIndex(card => card.id === id);

  if (deletedIndex === -1) return;

  flashcards = flashcards.filter(card => card.id !== id);

  if (deletedIndex < currentFlashcardIndex) {
    currentFlashcardIndex--;
  }

  if (currentFlashcardIndex >= flashcards.length) {
    currentFlashcardIndex = Math.max(0, flashcards.length - 1);
  }

  flashcardIsFlipped = false;

  updateFlashcards();
}

// =====================================
// FLASHCARDS - BUTTON EVENTS
// =====================================

document.getElementById('flashcardDisplay').addEventListener(
  'click',
  flipFlashcard
);

document.getElementById('flipFlashcard').addEventListener(
  'click',
  flipFlashcard
);

document.getElementById('previousFlashcard').addEventListener(
  'click',
  previousFlashcard
);

document.getElementById('nextFlashcard').addEventListener(
  'click',
  nextFlashcard
);

// Keyboard support for the flashcard
document.getElementById('flashcardDisplay').addEventListener(
  'keydown',
  function(event) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      flipFlashcard();
    }
  }
);

// =====================================
// EXAMS - ADD
// =====================================

function addExam() {
  const name = document.getElementById('examNameInput').value.trim();
  const subject = document.getElementById('examSubjectInput').value;
  const date = document.getElementById('examDateInput').value;
  const priority = document.getElementById('examPriorityInput').value;

  if (!name || !subject || !date) {
    alert('Please complete the exam name, subject and date.');
    return;
  }

  if (!isValidDate(date)) {
    alert('Please enter a valid date.');
    return;
  }

  exams.push({ name, subject, date, priority });

  document.getElementById('examNameInput').value = '';
  document.getElementById('examDateInput').value = '';
  document.getElementById('examPriorityInput').value = 'Medium';

  updateExams();
}

// =====================================
// EXAMS - DELETE
// =====================================

function deleteExam(exam) {
  if (!confirm('Are you sure you want to delete this exam?')) return;

  exams = exams.filter(item => item !== exam);
  updateExams();
}

// =====================================
// EXAMS - DISPLAY
// =====================================

function updateExams() {
  localStorage.setItem('exams', JSON.stringify(exams));

  const list = document.getElementById('examList');
  const dashboardList = document.getElementById('upcomingExamsList');

  list.innerHTML = '';
  dashboardList.innerHTML = '';

  const sortedExams = [...exams].sort(
    (a, b) => a.date.localeCompare(b.date)
  );

  if (sortedExams.length === 0) {
    list.textContent = 'No exams yet. Add your first exam above!';
    dashboardList.textContent = 'No upcoming exams.';
  } else {
    sortedExams.forEach(exam => {
      const card = document.createElement('div');
      card.className = 'exam-item';

      const title = document.createElement('h3');
      title.textContent = exam.name;

      const details = document.createElement('p');
      details.textContent = exam.subject + ' | ' + exam.date;

      const countdown = document.createElement('p');
      countdown.className = 'exam-countdown';
      countdown.textContent = getCountdownText(exam.date);

      const safePriority = ['Low', 'Medium', 'High'].includes(exam.priority)
        ? exam.priority
        : 'Medium';

      const priority = document.createElement('span');
      priority.className =
        'priority-label priority-' + safePriority.toLowerCase();
      priority.textContent = safePriority + ' Priority';

      const editButton = document.createElement('button');
      editButton.textContent = 'Edit';
      editButton.className = 'edit-button';
      editButton.onclick = () => editExam(exam);

      const deleteButton = document.createElement('button');
      deleteButton.textContent = 'Delete';
      deleteButton.className = 'delete-button';
      deleteButton.onclick = () => deleteExam(exam);

      card.append(
        title, details, countdown, priority,
        editButton, deleteButton
      );

      list.appendChild(card);
    });

    const todayString = getDateString(new Date());

    const upcoming = sortedExams
      .filter(exam => exam.date >= todayString)
      .slice(0, 5);

    if (upcoming.length === 0) {
      dashboardList.textContent = 'No upcoming exams. Enjoy the break!';
    } else {
      upcoming.forEach(exam => {
        const entry = document.createElement('div');
        entry.className = 'deadline-item';

        const name = document.createElement('strong');
        name.textContent = exam.name;

        const details = document.createElement('p');
        details.textContent = exam.subject + ' | ' + exam.date;

        const countdown = document.createElement('p');
        countdown.className = 'exam-countdown';
        countdown.textContent = getCountdownText(exam.date);

        entry.append(name, details, countdown);
        dashboardList.appendChild(entry);
      });
    }
  }

  updateCalendar();
}

// =====================================
// CALENDAR
// =====================================

function setCalendarMode(mode) {
  calendarMode = mode;
  updateCalendar();
}

function moveCalendar(amount) {
  const newDate = new Date(calendarDate);

  if (calendarMode === 'month') {
    newDate.setDate(1);
    newDate.setMonth(newDate.getMonth() + amount);
  } else {
    newDate.setDate(newDate.getDate() + amount * 7);
  }

  calendarDate = newDate;
  updateCalendar();
}

function goToToday() {
  calendarDate = new Date();
  calendarDate.setHours(0, 0, 0, 0);

  if (calendarMode === 'month') {
    calendarDate.setDate(1);
  }

  selectedDate = getDateString(new Date());
  updateCalendar();
}

function selectCalendarDate(dateString) {
  selectedDate = dateString;
  updateCalendar();
}

function updateCalendar() {
  const grid = document.getElementById('calendarGrid');
  const title = document.getElementById('calendarTitle');

  grid.innerHTML = '';

  const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  if (calendarMode === 'month') {
    title.textContent = calendarDate.toLocaleString('en', {
      month: 'long',
      year: 'numeric'
    });
  } else {
    const start = new Date(calendarDate);
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));

    const end = new Date(start);
    end.setDate(end.getDate() + 6);

    title.textContent =
      start.toLocaleDateString('en', {
        month: 'short',
        day: 'numeric'
      }) +
      ' - ' +
      end.toLocaleDateString('en', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
  }

  weekdays.forEach(day => {
    const heading = document.createElement('div');
    heading.className = 'calendar-heading';
    heading.textContent = day;
    grid.appendChild(heading);
  });

  let dates = [];

  if (calendarMode === 'month') {
    const first = new Date(
      calendarDate.getFullYear(),
      calendarDate.getMonth(),
      1
    );

    const last = new Date(
      calendarDate.getFullYear(),
      calendarDate.getMonth() + 1,
      0
    );

    const blanks = (first.getDay() + 6) % 7;

    for (let i = 0; i < blanks; i++) {
      dates.push(null);
    }

    for (let day = 1; day <= last.getDate(); day++) {
      dates.push(
        new Date(
          calendarDate.getFullYear(),
          calendarDate.getMonth(),
          day
        )
      );
    }
  } else {
    const start = new Date(calendarDate);
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));

    for (let i = 0; i < 7; i++) {
      const date = new Date(start);
      date.setDate(start.getDate() + i);
      dates.push(date);
    }
  }

  const todayString = getDateString(new Date());

  dates.forEach(date => {
    if (!date) {
      grid.appendChild(document.createElement('div'));
      return;
    }

    const dateString = getDateString(date);

    const assignments = homework.filter(
      item => item.date === dateString
    );

    const dayExams = exams.filter(
      exam => exam.date === dateString
    );

    const hasOverdue = assignments.some(
      item => !item.completed && item.date < todayString
    );

    const cell = document.createElement('div');
    cell.className = 'calendar-day';

    if (assignments.length > 0) cell.classList.add('has-homework');
    if (dayExams.length > 0) cell.classList.add('has-exam');
    if (hasOverdue) cell.classList.add('overdue');
    if (dateString === todayString) cell.classList.add('today');
    if (dateString === selectedDate) cell.classList.add('selected');

    const number = document.createElement('strong');
    number.textContent = date.getDate();
    cell.appendChild(number);

    if (assignments.length > 0) {
      const marker = document.createElement('span');
      marker.className = 'calendar-homework-marker';
      marker.textContent = assignments.length + ' homework';
      cell.appendChild(marker);
    }

    if (dayExams.length > 0) {
      const marker = document.createElement('span');
      marker.className = 'calendar-exam-marker';
      marker.textContent = dayExams.length + ' exam(s)';
      cell.appendChild(marker);
    }

    cell.onclick = () => selectCalendarDate(dateString);

    grid.appendChild(cell);
  });

  updateSelectedDate();
  updateUpcoming();
}

// =====================================
// SELECTED DATE
// =====================================

function updateSelectedDate() {
  const list = document.getElementById('selectedDateTasks');
  const heading = document.getElementById('selectedDateTitle');

  list.innerHTML = '';

  if (heading) {
    heading.textContent = selectedDate;
  }

  const assignments = homework.filter(
    item => item.date === selectedDate
  );

  const dayExams = exams.filter(
    exam => exam.date === selectedDate
  );

  if (assignments.length === 0 && dayExams.length === 0) {
    list.textContent = 'Nothing scheduled for this date.';
    return;
  }

  assignments.forEach(item => {
    const entry = document.createElement('div');
    entry.className = 'deadline-item';

    entry.textContent =
      '📚 HOMEWORK: ' +
      item.task +
      ' | ' +
      item.subject +
      (item.completed ? ' | Completed' : ' | Pending') +
      ' | ' +
      (item.priority || 'Medium') +
      ' priority';

    list.appendChild(entry);
  });

  dayExams.forEach(exam => {
    const entry = document.createElement('div');
    entry.className = 'deadline-item calendar-exam-entry';

    entry.textContent =
      '📝 EXAM: ' +
      exam.name +
      ' | ' +
      exam.subject +
      ' | ' +
      (exam.priority || 'Medium') +
      ' priority';

    list.appendChild(entry);
  });
}

// =====================================
// DUE TODAY
// =====================================

function updateDueToday() {
  const list = document.getElementById('dueTodayList');
  if (!list) return;

  list.innerHTML = '';

  const todayString = getDateString(new Date());

  const dueToday = homework.filter(
    item => !item.completed && item.date === todayString
  );

  if (dueToday.length === 0) {
    list.textContent = 'You have no assignments due today. Nice work!';
    return;
  }

  dueToday.forEach(item => {
    const entry = document.createElement('div');
    entry.className = 'deadline-item';

    entry.textContent =
      item.task +
      ' | ' +
      item.subject +
      ' | ' +
      (item.priority || 'Medium') +
      ' priority';

    list.appendChild(entry);
  });
}

// =====================================
// UPCOMING DEADLINES
// =====================================

function updateUpcoming() {
  const list = document.getElementById('upcomingList');
  list.innerHTML = '';

  const todayString = getDateString(new Date());

  const upcoming = homework
    .filter(item => !item.completed)
    .sort((a, b) => a.date.localeCompare(b.date));

  if (upcoming.length === 0) {
    list.textContent = 'No pending deadlines.';
    return;
  }

  upcoming.forEach(item => {
    const entry = document.createElement('div');
    entry.className = 'deadline-item';

    let text =
      item.task +
      ' | ' +
      item.subject +
      ' | ' +
      item.date +
      ' | ' +
      (item.priority || 'Medium') +
      ' priority';

    if (item.date < todayString) {
      entry.classList.add('task-overdue');
      text += ' | OVERDUE';
    }

    entry.textContent = text;
    list.appendChild(entry);
  });
}

// =====================================
// DATE IN HEADER
// =====================================

function updateTodayDate() {
  const dateElement = document.getElementById('todayDate');

  if (dateElement) {
    dateElement.textContent = new Date().toLocaleDateString('en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  }
}

// =====================================
// NAVIGATION
// =====================================

document.querySelectorAll('.nav-link').forEach(link => {
  link.addEventListener('click', function() {
    document.querySelectorAll('.nav-link').forEach(item => {
      item.classList.remove('active');
    });

    this.classList.add('active');
  });
});

// =====================================
// START APPLICATION
// =====================================

updateSubjects();
updateHomework();
updateExams();
updateNotes();
updateFlashcards();
updateTodayDate();
