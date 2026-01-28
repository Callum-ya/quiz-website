// ================================
// Quiz settings
// ================================
const QUESTIONS_JSON_PATH = "./questions.json";
const NUMBER_OF_QUESTIONS_PER_QUIZ = 10;

// ================================
// Grab the bits of the page we need
// ================================
const questionTextEl = document.getElementById("question");
const optionsContainerEl = document.getElementById("options");
const nextButtonEl = document.getElementById("nextBtn");
const restartButtonEl = document.getElementById("restartBtn");
const feedbackEl = document.getElementById("feedback");
const progressEl = document.getElementById("progress");
const scoreEl = document.getElementById("score");

// ================================
// Quiz state (these change as you play)
// ================================
let questionBank = [];          // All questions loaded from the JSON file
let quizQuestions = [];         // The random selection used for this run
let currentQuestionIndex = 0;   // Which question we are on (0 = first)
let currentScore = 0;           // How many the user has got right
let hasAnsweredThisQuestion = false; // Stops the user answering twice

// -------------------------------
// Helpers
// -------------------------------

/**
 * Returns a new shuffled copy of an array (Fisher–Yates shuffle).
 * We copy the array so we do not alter the original.
 */
function getShuffledCopy(originalArray) {
  const arrayCopy = [...originalArray];

  for (let i = arrayCopy.length - 1; i > 0; i--) {
    const randomIndex = Math.floor(Math.random() * (i + 1));
    [arrayCopy[i], arrayCopy[randomIndex]] = [arrayCopy[randomIndex], arrayCopy[i]];
  }

  return arrayCopy;
}

/**
 * Makes comparisons safer by ignoring extra spaces and letter case.
 * e.g. " Print " becomes "print"
 */
function normaliseText(text) {
  return String(text).trim().toLowerCase();
}

// -------------------------------
// Loading questions
// -------------------------------

/**
 * Loads questions from questions.json using fetch().
 * Returns an array of question objects.
 */
async function loadQuestionBank() {
  const response = await fetch(QUESTIONS_JSON_PATH);

  if (!response.ok) {
    throw new Error(`Could not load ${QUESTIONS_JSON_PATH} (HTTP ${response.status})`);
  }

  const jsonData = await response.json();

  if (!jsonData.questions || !Array.isArray(jsonData.questions)) {
    throw new Error('Your JSON must look like: { "questions": [ ... ] }');
  }

  return jsonData.questions;
}

// -------------------------------
// Starting / restarting
// -------------------------------

/**
 * Resets all quiz values and picks a random set of questions.
 */
function startNewQuiz() {
  currentScore = 0;
  currentQuestionIndex = 0;
  hasAnsweredThisQuestion = false;

  // Pick random questions for this run
  const shuffledBank = getShuffledCopy(questionBank);
  const howMany = Math.min(NUMBER_OF_QUESTIONS_PER_QUIZ, shuffledBank.length);
  quizQuestions = shuffledBank.slice(0, howMany);

  // Button visibility for "in progress" quiz
  nextButtonEl.hidden = false;
  nextButtonEl.disabled = true;
  restartButtonEl.hidden = true;

  showCurrentQuestion();
}

// -------------------------------
// Showing a question on the page
// -------------------------------

/**
 * Updates the page to show the current question and its options.
 */
function showCurrentQuestion() {
  // Reset per-question state
  hasAnsweredThisQuestion = false;
  feedbackEl.textContent = "";
  nextButtonEl.disabled = true;

  // Get the question we should show
  const currentQuestion = quizQuestions[currentQuestionIndex];

  // Put question text on the page
  questionTextEl.textContent = currentQuestion.question;

  // Update progress + score at the top
  progressEl.textContent = `${currentQuestionIndex + 1}/${quizQuestions.length}`;
  scoreEl.textContent = `Score: ${currentScore}`;

  // Clear old option buttons
  optionsContainerEl.innerHTML = "";

  // Shuffle the options so they appear in a random order
  const shuffledOptions = getShuffledCopy(currentQuestion.options);

  // Create a button for each option
  shuffledOptions.forEach((optionText) => {
    const optionButton = document.createElement("button");
    optionButton.type = "button";
    optionButton.className = "option";
    optionButton.textContent = optionText;

    // When clicked, check the answer
    optionButton.addEventListener("click", () => {
      handleOptionClicked(optionText, optionButton);
    });

    optionsContainerEl.appendChild(optionButton);
  });
}

// -------------------------------
// Answer checking
// -------------------------------

/**
 * Runs when the user clicks an option button.
 * - checks if it is correct
 * - adds CSS classes for correct/wrong
 * - updates score and feedback
 * - locks the question so you can't answer twice
 */
function handleOptionClicked(chosenOptionText, chosenButtonEl) {
  if (hasAnsweredThisQuestion) return; // already answered, do nothing
  hasAnsweredThisQuestion = true;

  // Enable "Next" now that an answer has been chosen
  nextButtonEl.disabled = false;

  const currentQuestion = quizQuestions[currentQuestionIndex];

  const chosen = normaliseText(chosenOptionText);
  const correct = normaliseText(currentQuestion.answer);

  const isCorrect = chosen === correct;

  if (isCorrect) {
    currentScore += 1;
    feedbackEl.textContent = "✅ Correct!";
    chosenButtonEl.classList.add("correct");
  } else {
    feedbackEl.textContent = `❌ Not quite. Correct answer: ${currentQuestion.answer}`;
    chosenButtonEl.classList.add("wrong");

    // Also highlight the correct option button
    markCorrectOptionButton(correct);
  }

  // Update score display
  scoreEl.textContent = `Score: ${currentScore}`;

  // Disable all option buttons so the user cannot change their mind
  disableAllOptionButtons();
}

/**
 * Adds the "correct" CSS class to the button that matches the correct answer.
 */
function markCorrectOptionButton(normalisedCorrectAnswer) {
  const allOptionButtons = Array.from(optionsContainerEl.children);

  allOptionButtons.forEach((buttonEl) => {
    const buttonText = normaliseText(buttonEl.textContent);
    if (buttonText === normalisedCorrectAnswer) {
      buttonEl.classList.add("correct");
    }
  });
}

/**
 * Disables every option button for the current question.
 */
function disableAllOptionButtons() {
  const allOptionButtons = Array.from(optionsContainerEl.children);
  allOptionButtons.forEach((buttonEl) => {
    buttonEl.disabled = true;
  });
}

// -------------------------------
// Moving through the quiz
// -------------------------------

/**
 * Goes to the next question, or ends the quiz if we are at the end.
 */
function goToNextQuestion() {
  const isLastQuestion = currentQuestionIndex >= quizQuestions.length - 1;

  if (isLastQuestion) {
    showFinalResult();
    return;
  }

  currentQuestionIndex += 1;
  showCurrentQuestion();
}

/**
 * Shows the final score and the restart button.
 */
function showFinalResult() {
  questionTextEl.textContent = `Finished! You scored ${currentScore}/${quizQuestions.length}.`;
  optionsContainerEl.innerHTML = "";
  feedbackEl.textContent = "";

  nextButtonEl.hidden = true;
  restartButtonEl.hidden = false;
}

// -------------------------------
// Wire up buttons + start the app
// -------------------------------

nextButtonEl.addEventListener("click", goToNextQuestion);
restartButtonEl.addEventListener("click", startNewQuiz);

/**
 * Main start-up (loads questions then starts a quiz).
 */
(async function initialiseQuizApp() {
  try {
    questionBank = await loadQuestionBank();
    startNewQuiz();
  } catch (error) {
    questionTextEl.textContent = "Could not start the quiz.";
    feedbackEl.textContent = error.message;
    console.error(error);
  }
})();
