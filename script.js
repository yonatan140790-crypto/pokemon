const scoreValue = document.getElementById("scoreValue");
const roundValue = document.getElementById("roundValue");
const typeHint = document.getElementById("typeHint");
const nameLength = document.getElementById("nameLength");
const pokemonImage = document.getElementById("pokemonImage");
const messageBox = document.getElementById("messageBox");
const optionsContainer = document.getElementById("optionsContainer");
const skipButton = document.getElementById("skipButton");
const revealButton = document.getElementById("revealButton");

let score = 0;
let round = 0;
let currentPokemon = null;
let guessed = false;
const maxPokemonId = 151;

function capitalize(value) {
  return value
    .toLowerCase()
    .split("-")
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(" ");
}

function shuffleArray(array) {
  return array.sort(() => Math.random() - 0.5);
}

async function fetchPokemonData(id) {
  const response = await fetch(`https://pokeapi.co/api/v2/pokemon/${id}`);
  if (!response.ok) throw new Error("Unable to load Pokémon.");
  const pokemon = await response.json();
  const sprite = pokemon.sprites.other["official-artwork"].front_default || pokemon.sprites.front_default;
  return {
    id,
    name: pokemon.name,
    types: pokemon.types.map((item) => item.type.name),
    image: sprite,
  };
}

function randomPokemonId() {
  return Math.floor(Math.random() * maxPokemonId) + 1;
}

function generateUniqueRandomIds(count, excludeId) {
  const ids = new Set();
  while (ids.size < count) {
    const id = randomPokemonId();
    if (id !== excludeId) ids.add(id);
  }
  return Array.from(ids);
}

function disableOptionButtons(disabled) {
  optionsContainer.querySelectorAll("button").forEach((button) => {
    button.disabled = disabled;
  });
}

function setMessage(text, type = "info") {
  messageBox.textContent = text;
  messageBox.style.color = type === "error" ? "#ffb3b3" : type === "success" ? "#b8ffb9" : "#dbe3fb";
}

function updateScoreboard() {
  scoreValue.textContent = score;
  roundValue.textContent = round;
}

function setPokemonImage(src, name) {
  pokemonImage.src = src;
  pokemonImage.alt = `Silhouette of ${name}`;
  pokemonImage.classList.add("blur");
  pokemonImage.onload = () => {
    if (!guessed) pokemonImage.classList.add("blur");
  };
}

async function loadNextPokemon() {
  round += 1;
  guessed = false;
  optionsContainer.innerHTML = "";
  revealButton.textContent = "Reveal";
  skipButton.disabled = false;

  updateScoreboard();
  setMessage("Loading a new Pokémon...", "info");

  try {
    const pokemon = await fetchPokemonData(randomPokemonId());
    const wrongIds = generateUniqueRandomIds(3, pokemon.id);
    const wrongPokemons = await Promise.all(wrongIds.map(fetchPokemonData));
    const options = shuffleArray([pokemon.name, ...wrongPokemons.map((item) => item.name)]);

    currentPokemon = {
      ...pokemon,
      options,
    };

    typeHint.textContent = currentPokemon.types.map(capitalize).join(" / ");
    nameLength.textContent = `${currentPokemon.name.length} letters`;
    setPokemonImage(currentPokemon.image, currentPokemon.name);
    renderOptions(currentPokemon.options);
    setMessage("Pick the right Pokémon name from the options.");
  } catch (error) {
    setMessage("The Pokémon API did not respond. Reload the page to try again.", "error");
    console.error(error);
  }
}

function renderOptions(options) {
  optionsContainer.innerHTML = "";
  options.forEach((option) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "option-button";
    button.textContent = capitalize(option);
    button.addEventListener("click", () => selectOption(option, button));
    optionsContainer.appendChild(button);
  });
}

function selectOption(option, button) {
  if (!currentPokemon || guessed) return;
  if (option === currentPokemon.name) {
    button.classList.add("correct");
    finishRound(true);
  } else {
    button.classList.add("wrong");
    button.disabled = true;
    score = Math.max(0, score - 30);
    updateScoreboard();
    setMessage("Incorrect! -30 points. Try another option.", "error");
  }
}

function revealCurrentPokemon() {
  if (!currentPokemon) return;
  pokemonImage.classList.remove("blur");
  guessed = true;
  disableOptionButtons(true);
  setMessage(`It was ${capitalize(currentPokemon.name)}! Press Next for another Pokémon.`, "success");
  revealButton.textContent = "Next";
}

function finishRound(correct) {
  if (correct) {
    score += 120;
    setMessage(`Nice! That was ${capitalize(currentPokemon.name)}. +120 points!`, "success");
  } else {
    setMessage(`Skipped! The answer was ${capitalize(currentPokemon.name)}.`, "info");
  }
  pokemonImage.classList.remove("blur");
  guessed = true;
  disableOptionButtons(true);
  updateScoreboard();
  revealButton.textContent = "Next";

  if (correct) {
    setTimeout(() => {
      loadNextPokemon();
    }, 1200);
  }
}

skipButton.addEventListener("click", () => {
  if (!currentPokemon || guessed) return;
  finishRound(false);
});

revealButton.addEventListener("click", () => {
  if (!currentPokemon) return;
  if (!guessed) {
    revealCurrentPokemon();
    return;
  }
  loadNextPokemon();
});

window.addEventListener("load", () => {
  updateScoreboard();
  loadNextPokemon();
});
