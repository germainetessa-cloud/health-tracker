// ---------- Storage helpers ----------
const STORE_KEY = "healthTrackerData_v1";

function loadData() {
  const raw = localStorage.getItem(STORE_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      return {
        meals: parsed.meals || [],
        favorites: parsed.favorites || [],
        grocery: parsed.grocery || [],
        workouts: parsed.workouts || [],
        recipes: parsed.recipes || []
      };
    } catch (e) { /* fall through */ }
  }
  return { meals: [], favorites: [], grocery: [], workouts: [], recipes: [] };
}

function saveData() {
  localStorage.setItem(STORE_KEY, JSON.stringify(data));
}

let data = loadData();

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function timeStr() {
  const d = new Date();
  let h = d.getHours(), m = String(d.getMinutes()).padStart(2, "0");
  const ampm = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return `${h}:${m} ${ampm}`;
}

// ---------- Calorie estimator ----------
// Each entry's "cals" is for one typical unit (shown in "unit") — e.g. 1 egg, 1 cup, 1 tbsp.
// Quantities typed by the user are treated as a multiplier of that typical unit.
const ING_DB = [
  { name: "egg", unit: "each", cals: 78, aliases: ["egg", "eggs", "whole egg", "boiled egg", "fried egg"] },
  { name: "egg white", unit: "each", cals: 17, aliases: ["egg white", "egg whites"] },
  { name: "chicken breast", unit: "serving", cals: 165, aliases: ["chicken breast", "chicken breasts", "grilled chicken", "cooked chicken"] },
  { name: "ground beef", unit: "serving", cals: 215, aliases: ["ground beef", "beef mince", "hamburger meat"] },
  { name: "steak", unit: "serving", cals: 271, aliases: ["steak", "beef steak", "sirloin"] },
  { name: "bacon", unit: "slice", cals: 43, aliases: ["bacon", "bacon strip", "bacon slice"] },
  { name: "salmon", unit: "serving", cals: 208, aliases: ["salmon", "salmon fillet"] },
  { name: "shrimp", unit: "serving", cals: 99, aliases: ["shrimp", "prawns"] },
  { name: "tuna", unit: "serving", cals: 132, aliases: ["tuna", "canned tuna"] },
  { name: "tofu", unit: "serving", cals: 76, aliases: ["tofu"] },
  { name: "turkey breast", unit: "serving", cals: 135, aliases: ["turkey breast", "turkey", "deli turkey"] },
  { name: "black beans", unit: "cup", cals: 132, aliases: ["black beans", "beans"] },
  { name: "chickpeas", unit: "cup", cals: 269, aliases: ["chickpeas", "garbanzo beans"] },
  { name: "lentils", unit: "cup", cals: 230, aliases: ["lentils"] },
  { name: "greek yogurt", unit: "3/4 cup", cals: 100, aliases: ["greek yogurt", "yogurt"] },
  { name: "cottage cheese", unit: "1/2 cup", cals: 110, aliases: ["cottage cheese"] },
  { name: "milk", unit: "cup", cals: 103, aliases: ["milk"] },
  { name: "almond milk", unit: "cup", cals: 39, aliases: ["almond milk"] },
  { name: "almonds", unit: "oz", cals: 164, aliases: ["almonds", "almond"] },
  { name: "walnuts", unit: "oz", cals: 185, aliases: ["walnuts", "walnut"] },
  { name: "peanut butter", unit: "tbsp", cals: 94, aliases: ["peanut butter"] },
  { name: "almond butter", unit: "tbsp", cals: 98, aliases: ["almond butter"] },
  { name: "cheddar cheese", unit: "oz", cals: 113, aliases: ["cheddar cheese", "cheddar", "cheese"] },
  { name: "mozzarella cheese", unit: "oz", cals: 85, aliases: ["mozzarella cheese", "mozzarella"] },
  { name: "parmesan cheese", unit: "tbsp", cals: 22, aliases: ["parmesan cheese", "parmesan"] },
  { name: "butter", unit: "tbsp", cals: 102, aliases: ["butter"] },
  { name: "olive oil", unit: "tbsp", cals: 119, aliases: ["olive oil"] },
  { name: "avocado", unit: "each", cals: 234, aliases: ["avocado", "avocados"] },
  { name: "white rice", unit: "cup", cals: 205, aliases: ["white rice", "rice"] },
  { name: "brown rice", unit: "cup", cals: 216, aliases: ["brown rice"] },
  { name: "quinoa", unit: "cup", cals: 222, aliases: ["quinoa"] },
  { name: "oatmeal", unit: "cup", cals: 166, aliases: ["oatmeal", "oats"] },
  { name: "bread", unit: "slice", cals: 80, aliases: ["bread", "toast", "slice of bread"] },
  { name: "bagel", unit: "each", cals: 245, aliases: ["bagel"] },
  { name: "tortilla", unit: "each", cals: 150, aliases: ["tortilla", "wrap"] },
  { name: "pasta", unit: "cup", cals: 221, aliases: ["pasta", "noodles"] },
  { name: "sweet potato", unit: "each", cals: 112, aliases: ["sweet potato", "sweet potatoes"] },
  { name: "potato", unit: "each", cals: 161, aliases: ["potato", "potatoes"] },
  { name: "popcorn", unit: "cup", cals: 31, aliases: ["popcorn"] },
  { name: "granola", unit: "1/2 cup", cals: 200, aliases: ["granola"] },
  { name: "cereal", unit: "cup", cals: 110, aliases: ["cereal"] },
  { name: "banana", unit: "each", cals: 105, aliases: ["banana", "bananas"] },
  { name: "apple", unit: "each", cals: 95, aliases: ["apple", "apples"] },
  { name: "orange", unit: "each", cals: 62, aliases: ["orange", "oranges"] },
  { name: "strawberries", unit: "cup", cals: 49, aliases: ["strawberries", "strawberry"] },
  { name: "blueberries", unit: "cup", cals: 84, aliases: ["blueberries", "blueberry", "berries"] },
  { name: "grapes", unit: "cup", cals: 104, aliases: ["grapes"] },
  { name: "mango", unit: "cup", cals: 99, aliases: ["mango"] },
  { name: "pineapple", unit: "cup", cals: 82, aliases: ["pineapple"] },
  { name: "watermelon", unit: "cup", cals: 46, aliases: ["watermelon"] },
  { name: "broccoli", unit: "cup", cals: 55, aliases: ["broccoli"] },
  { name: "spinach", unit: "cup", cals: 7, aliases: ["spinach"] },
  { name: "kale", unit: "cup", cals: 33, aliases: ["kale"] },
  { name: "carrot", unit: "each", cals: 25, aliases: ["carrot", "carrots"] },
  { name: "bell pepper", unit: "each", cals: 24, aliases: ["bell pepper", "pepper"] },
  { name: "tomato", unit: "each", cals: 22, aliases: ["tomato", "tomatoes"] },
  { name: "cucumber", unit: "1/2 cup", cals: 8, aliases: ["cucumber"] },
  { name: "zucchini", unit: "cup", cals: 20, aliases: ["zucchini"] },
  { name: "mushrooms", unit: "cup", cals: 15, aliases: ["mushrooms", "mushroom"] },
  { name: "onion", unit: "each", cals: 44, aliases: ["onion", "onions"] },
  { name: "garlic", unit: "clove", cals: 4, aliases: ["garlic", "garlic clove"] },
  { name: "cauliflower", unit: "cup", cals: 25, aliases: ["cauliflower"] },
  { name: "green beans", unit: "cup", cals: 31, aliases: ["green beans"] },
  { name: "corn", unit: "cup", cals: 132, aliases: ["corn"] },
  { name: "peas", unit: "cup", cals: 62, aliases: ["peas"] },
  { name: "mayonnaise", unit: "tbsp", cals: 94, aliases: ["mayonnaise", "mayo"] },
  { name: "ketchup", unit: "tbsp", cals: 17, aliases: ["ketchup"] },
  { name: "mustard", unit: "tbsp", cals: 3, aliases: ["mustard"] },
  { name: "ranch dressing", unit: "tbsp", cals: 73, aliases: ["ranch dressing", "ranch"] },
  { name: "vinaigrette", unit: "tbsp", cals: 45, aliases: ["vinaigrette", "salad dressing"] },
  { name: "hummus", unit: "tbsp", cals: 25, aliases: ["hummus"] },
  { name: "soy sauce", unit: "tbsp", cals: 8, aliases: ["soy sauce"] },
  { name: "honey", unit: "tbsp", cals: 64, aliases: ["honey"] },
  { name: "maple syrup", unit: "tbsp", cals: 52, aliases: ["maple syrup", "syrup"] },
  { name: "sugar", unit: "tbsp", cals: 49, aliases: ["sugar"] },
  { name: "jam", unit: "tbsp", cals: 56, aliases: ["jam", "jelly"] },
  { name: "dark chocolate", unit: "oz", cals: 170, aliases: ["dark chocolate", "chocolate"] },
  { name: "protein bar", unit: "each", cals: 200, aliases: ["protein bar"] },
  { name: "protein shake", unit: "each", cals: 150, aliases: ["protein shake", "protein powder"] },
  { name: "coffee", unit: "cup", cals: 2, aliases: ["coffee", "black coffee"] },
  { name: "latte", unit: "each", cals: 150, aliases: ["latte"] },
  { name: "wine", unit: "glass", cals: 125, aliases: ["wine", "glass of wine"] },
  { name: "beer", unit: "bottle", cals: 153, aliases: ["beer"] },
  { name: "tortilla chips", unit: "oz", cals: 140, aliases: ["tortilla chips", "chips"] },
  { name: "rice cakes", unit: "each", cals: 35, aliases: ["rice cake", "rice cakes"] },
  { name: "hard cheese slice", unit: "slice", cals: 70, aliases: ["cheese slice"] }
];

const ING_CATEGORY_MAP = {
  Produce: ["avocado", "sweet potato", "potato", "banana", "apple", "orange", "strawberries", "blueberries",
    "grapes", "mango", "pineapple", "watermelon", "broccoli", "spinach", "kale", "carrot", "bell pepper",
    "tomato", "cucumber", "zucchini", "mushrooms", "onion", "garlic", "cauliflower", "green beans", "corn", "peas"],
  Protein: ["egg", "egg white", "chicken breast", "ground beef", "steak", "bacon", "salmon", "shrimp", "tuna",
    "tofu", "turkey breast", "black beans", "chickpeas", "lentils"],
  Dairy: ["greek yogurt", "cottage cheese", "milk", "almond milk", "cheddar cheese", "mozzarella cheese",
    "parmesan cheese", "butter", "hard cheese slice"],
  Pantry: ["almonds", "walnuts", "peanut butter", "almond butter", "olive oil", "white rice", "brown rice",
    "quinoa", "oatmeal", "bread", "bagel", "tortilla", "pasta", "popcorn", "granola", "cereal", "mayonnaise",
    "ketchup", "mustard", "ranch dressing", "vinaigrette", "hummus", "soy sauce", "honey", "maple syrup",
    "sugar", "jam", "dark chocolate", "protein bar", "protein shake", "coffee", "tortilla chips", "rice cakes"]
};
ING_DB.forEach(entry => {
  entry.category = "Other";
  for (const [cat, names] of Object.entries(ING_CATEGORY_MAP)) {
    if (names.includes(entry.name)) { entry.category = cat; break; }
  }
});

const UNIT_WORDS = new Set([
  "cup", "cups", "tbsp", "tablespoon", "tablespoons", "tsp", "teaspoon", "teaspoons",
  "oz", "ounce", "ounces", "g", "gram", "grams", "slice", "slices", "medium", "large",
  "small", "whole", "piece", "pieces", "clove", "cloves", "glass", "bottle", "serving", "servings", "of", "a", "an"
]);

function matchIngredientEntry(key) {
  let best = null;
  let bestScore = 0;
  for (const entry of ING_DB) {
    for (const alias of entry.aliases) {
      let score = 0;
      if (alias === key) score = 3;
      else if (key.split(" ").includes(alias) || alias.split(" ").every(w => key.includes(w))) score = 2;
      else if (key.includes(alias) || alias.includes(key)) score = 1;
      if (score > bestScore || (score === bestScore && score > 0 && alias.length > (best ? best.alias.length : 0))) {
        bestScore = score;
        best = entry;
      }
    }
  }
  return best;
}

function stripQtyAndUnits(line) {
  const words = line.trim().toLowerCase().split(/\s+/);
  let qty = 1;
  if (/^\d+(\.\d+)?$/.test(words[0]) || /^\d+\/\d+$/.test(words[0])) {
    qty = words[0].includes("/")
      ? words[0].split("/").reduce((a, b) => Number(a) / Number(b))
      : parseFloat(words[0]);
    words.shift();
  }
  const key = words.filter(w => !UNIT_WORDS.has(w)).join(" ").trim();
  return { qty, key };
}

function parseIngredientLine(line) {
  const raw = line.trim();
  if (!raw) return null;
  const { qty, key } = stripQtyAndUnits(raw);
  if (!key) return { raw, qty, matched: false };
  const entry = matchIngredientEntry(key);
  if (!entry) return { raw, qty, matched: false };
  return { raw, qty, matched: true, name: entry.name, calories: Math.round(entry.cals * qty) };
}

function guessGroceryCategory(line) {
  const { key } = stripQtyAndUnits(line);
  if (!key) return "Other";
  const entry = matchIngredientEntry(key);
  return entry ? entry.category : "Other";
}

function estimateCaloriesFromText(text) {
  const lines = text.split(/[,\n]/).map(s => s.trim()).filter(Boolean);
  let total = 0;
  const unmatched = [];
  const matched = [];
  lines.forEach(line => {
    const parsed = parseIngredientLine(line);
    if (!parsed) return;
    if (parsed.matched) {
      total += parsed.calories;
      matched.push(parsed);
    } else {
      unmatched.push(parsed.raw);
    }
  });
  return { total: Math.round(total), matched, unmatched };
}

function friendlyDate(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  const today = new Date();
  const todayMid = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const diffDays = Math.round((todayMid - dt) / 86400000);
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  return dt.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
}

// ---------- Toast ----------
let toastTimer;
function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 1800);
}

// ---------- Tab navigation ----------
function goToView(view) {
  document.querySelectorAll(".view").forEach(v => v.classList.add("hidden"));
  document.getElementById(`view-${view}`).classList.remove("hidden");
  document.querySelectorAll(".tab-btn").forEach(b => b.classList.toggle("active", b.dataset.view === view));
  renderAll();
}

document.querySelectorAll(".tab-btn").forEach(btn => {
  btn.addEventListener("click", () => goToView(btn.dataset.view));
});

document.querySelectorAll("[data-goto]").forEach(btn => {
  btn.addEventListener("click", () => goToView(btn.dataset.goto));
});

// ---------- Header date ----------
function renderHeaderDate() {
  const d = new Date();
  document.getElementById("topbarDate").textContent = d.toLocaleDateString(undefined, {
    weekday: "long", month: "long", day: "numeric"
  });
}

// ---------- MEALS ----------
let selectedMealType = "Breakfast";
function setMealType(type) {
  selectedMealType = type;
  document.querySelectorAll("[data-mealtype]").forEach(b => b.classList.toggle("active", b.dataset.mealtype === type));
}
document.querySelectorAll("[data-mealtype]").forEach(btn => {
  btn.addEventListener("click", () => setMealType(btn.dataset.mealtype));
});
setMealType("Breakfast");

function duplicateMeal(m) {
  setMealType(m.type);
  document.getElementById("mealName").value = m.name;
  document.getElementById("mealIngredients").value = m.ingredients || "";
  document.getElementById("mealCalories").value = m.calories != null ? m.calories : "";
  document.getElementById("mealNotes").value = m.notes || "";
  showToast("Loaded — review & tap Log It");
  document.querySelector("#view-meals .card").scrollIntoView({ behavior: "smooth", block: "start" });
}

document.getElementById("estimateCaloriesBtn").addEventListener("click", () => {
  const text = document.getElementById("mealIngredients").value.trim();
  if (!text) { showToast("List some ingredients first"); return; }
  const { total, unmatched } = estimateCaloriesFromText(text);
  document.getElementById("mealCalories").value = total || "";
  if (unmatched.length) {
    showToast(`Couldn't estimate: ${unmatched.slice(0, 2).join(", ")}${unmatched.length > 2 ? "…" : ""}`);
  } else {
    showToast(`Estimated ${total} cal`);
  }
});

document.getElementById("mealForm").addEventListener("submit", e => {
  e.preventDefault();
  const nameInput = document.getElementById("mealName");
  const ingredientsInput = document.getElementById("mealIngredients");
  const caloriesInput = document.getElementById("mealCalories");
  const notesInput = document.getElementById("mealNotes");
  const name = nameInput.value.trim();
  if (!name) return;
  data.meals.unshift({
    id: uid(),
    date: todayStr(),
    time: timeStr(),
    type: selectedMealType,
    name,
    ingredients: ingredientsInput.value.trim(),
    calories: caloriesInput.value ? Number(caloriesInput.value) : null,
    notes: notesInput.value.trim()
  });
  saveData();
  nameInput.value = "";
  ingredientsInput.value = "";
  caloriesInput.value = "";
  notesInput.value = "";
  showToast(`${selectedMealType} logged 🌿`);
  renderAll();
});

document.getElementById("mealSaveFavBtn").addEventListener("click", () => {
  const name = document.getElementById("mealName").value.trim();
  if (!name) { showToast("Type a meal name first"); return; }
  if (data.favorites.some(f => f.name.toLowerCase() === name.toLowerCase())) {
    showToast("Already a favorite");
    return;
  }
  const ingredients = document.getElementById("mealIngredients").value.trim();
  const caloriesVal = document.getElementById("mealCalories").value;
  data.favorites.unshift({
    id: uid(),
    name,
    type: selectedMealType,
    ingredients,
    calories: caloriesVal ? Number(caloriesVal) : null
  });
  saveData();
  showToast("Saved to favorites ⭐");
  renderFavorites();
});

function renderFavorites() {
  const el = document.getElementById("favoritesList");
  if (!data.favorites.length) {
    el.innerHTML = `<div class="empty-state">No favorites yet — save a meal to log it in one tap next time.</div>`;
    return;
  }
  el.innerHTML = "";
  data.favorites.forEach(fav => {
    const chip = document.createElement("button");
    chip.className = "fav-chip";
    chip.type = "button";
    chip.textContent = `${mealTypeIcon(fav.type)} ${fav.name}`;
    chip.addEventListener("click", () => {
      data.meals.unshift({
        id: uid(), date: todayStr(), time: timeStr(),
        type: fav.type, name: fav.name,
        ingredients: fav.ingredients || "",
        calories: fav.calories != null ? fav.calories : null,
        notes: ""
      });
      saveData();
      showToast(`${fav.name} logged 🌿`);
      renderAll();
    });
    chip.addEventListener("contextmenu", e => {
      e.preventDefault();
      if (confirm(`Remove "${fav.name}" from favorites?`)) {
        data.favorites = data.favorites.filter(f => f.id !== fav.id);
        saveData();
        renderFavorites();
      }
    });
    el.appendChild(chip);
  });
}

function mealTypeIcon(type) {
  return { Breakfast: "☀️", Lunch: "🥗", Dinner: "🌙", Snack: "🍑" }[type] || "🍽️";
}

function renderMeals() {
  const today = todayStr();
  const todays = data.meals.filter(m => m.date === today);
  const el = document.getElementById("mealsList");
  el.innerHTML = "";
  if (!todays.length) {
    el.innerHTML = `<div class="empty-state">No meals logged today yet.</div>`;
  } else {
    todays.forEach(m => el.appendChild(mealItemEl(m)));
  }

  const todayCals = todays.reduce((sum, m) => sum + (m.calories || 0), 0);
  const calTotalEl = document.getElementById("todayCaloriesTotal");
  calTotalEl.textContent = todayCals ? `· ${todayCals.toLocaleString()} cal` : "";

  const past = data.meals.filter(m => m.date !== today).slice(0, 15);
  const histEl = document.getElementById("mealsHistory");
  histEl.innerHTML = "";
  if (!past.length) {
    histEl.innerHTML = `<div class="empty-state">Nothing logged before today yet.</div>`;
  } else {
    past.forEach(m => histEl.appendChild(mealItemEl(m, true)));
  }
}

function mealItemEl(m, showDate) {
  const div = document.createElement("div");
  div.className = "list-item";
  div.innerHTML = `
    <div class="icon">${mealTypeIcon(m.type)}</div>
    <div class="content">
      <div class="title">${escapeHtml(m.name)}${m.calories ? ` <span class="cal-badge">${m.calories} cal</span>` : ""}</div>
      <div class="meta">${m.type} · ${showDate ? friendlyDate(m.date) + " · " : ""}${m.time}${m.notes ? " · " + escapeHtml(m.notes) : ""}</div>
    </div>
    <div class="item-actions">
      <button class="dup-btn" aria-label="Duplicate">⧉</button>
      <button class="del-btn" aria-label="Delete">✕</button>
    </div>
  `;
  div.querySelector(".dup-btn").addEventListener("click", () => duplicateMeal(m));
  div.querySelector(".del-btn").addEventListener("click", () => {
    data.meals = data.meals.filter(x => x.id !== m.id);
    saveData();
    renderAll();
  });
  return div;
}

// ---------- GROCERY ----------
document.getElementById("groceryForm").addEventListener("submit", e => {
  e.preventDefault();
  const input = document.getElementById("groceryItem");
  const item = input.value.trim();
  if (!item) return;
  data.grocery.unshift({
    id: uid(),
    item,
    category: document.getElementById("groceryCategory").value,
    checked: false
  });
  saveData();
  input.value = "";
  renderAll();
});

document.getElementById("clearCheckedBtn").addEventListener("click", () => {
  const before = data.grocery.length;
  data.grocery = data.grocery.filter(g => !g.checked);
  if (data.grocery.length !== before) {
    saveData();
    showToast("Checked items cleared");
    renderAll();
  }
});

const CATEGORY_ORDER = ["Produce", "Protein", "Dairy", "Pantry", "Frozen", "Other"];
const CATEGORY_ICON = { Produce: "🥬", Protein: "🍗", Dairy: "🧀", Pantry: "🫙", Frozen: "🧊", Other: "✨" };

function renderGrocery() {
  const wrap = document.getElementById("groceryCategories");
  wrap.innerHTML = "";
  if (!data.grocery.length) {
    wrap.innerHTML = `<div class="empty-state">Your list is empty — add something above.</div>`;
    return;
  }
  CATEGORY_ORDER.forEach(cat => {
    const items = data.grocery.filter(g => g.category === cat);
    if (!items.length) return;
    const title = document.createElement("div");
    title.className = "grocery-cat-title";
    title.textContent = `${CATEGORY_ICON[cat]} ${cat}`;
    wrap.appendChild(title);
    items.forEach(g => {
      const row = document.createElement("div");
      row.className = "grocery-item" + (g.checked ? " checked" : "");
      row.innerHTML = `
        <div class="g-check">${g.checked ? "✓" : ""}</div>
        <div class="g-label">${escapeHtml(g.item)}</div>
        <button class="del-btn" aria-label="Delete">✕</button>
      `;
      row.querySelector(".g-check").addEventListener("click", () => {
        g.checked = !g.checked;
        saveData();
        renderAll();
      });
      row.querySelector(".del-btn").addEventListener("click", () => {
        data.grocery = data.grocery.filter(x => x.id !== g.id);
        saveData();
        renderAll();
      });
      wrap.appendChild(row);
    });
  });
}

// ---------- RECIPES ----------
document.getElementById("recipeForm").addEventListener("submit", e => {
  e.preventDefault();
  const nameInput = document.getElementById("recipeName");
  const sourceInput = document.getElementById("recipeSource");
  const ingredientsInput = document.getElementById("recipeIngredients");
  const notesInput = document.getElementById("recipeNotes");
  const name = nameInput.value.trim();
  const ingredients = ingredientsInput.value.trim();
  if (!name || !ingredients) return;
  data.recipes.unshift({
    id: uid(),
    name,
    source: sourceInput.value.trim(),
    ingredients,
    notes: notesInput.value.trim()
  });
  saveData();
  nameInput.value = "";
  sourceInput.value = "";
  ingredientsInput.value = "";
  notesInput.value = "";
  showToast("Recipe saved 📖");
  renderRecipes();
});

function addRecipeIngredientsToGrocery(recipe) {
  const lines = recipe.ingredients.split(/[,\n]/).map(s => s.trim()).filter(Boolean);
  const existing = new Set(data.grocery.map(g => g.item.toLowerCase()));
  let added = 0, skipped = 0;
  lines.forEach(line => {
    if (existing.has(line.toLowerCase())) { skipped++; return; }
    data.grocery.unshift({
      id: uid(),
      item: line,
      category: guessGroceryCategory(line),
      checked: false
    });
    existing.add(line.toLowerCase());
    added++;
  });
  saveData();
  showToast(skipped ? `Added ${added} items (${skipped} already on list)` : `Added ${added} items to grocery list 🛒`);
  renderAll();
}

function renderRecipes() {
  const el = document.getElementById("recipesList");
  el.innerHTML = "";
  if (!data.recipes.length) {
    el.innerHTML = `<div class="empty-state">No recipes saved yet — add one above.</div>`;
    return;
  }
  data.recipes.forEach(r => {
    const ingredientLines = r.ingredients.split(/[,\n]/).map(s => s.trim()).filter(Boolean);
    const div = document.createElement("div");
    div.className = "list-item recipe-item";
    div.innerHTML = `
      <div class="icon">📖</div>
      <div class="content">
        <div class="title">${escapeHtml(r.name)}</div>
        <div class="meta">${ingredientLines.length} ingredient${ingredientLines.length === 1 ? "" : "s"}${r.source ? ` · <a href="${escapeHtml(r.source)}" target="_blank" rel="noopener">source ↗</a>` : ""}</div>
        <div class="recipe-details hidden">
          <ul class="recipe-ingredients">${ingredientLines.map(l => `<li>${escapeHtml(l)}</li>`).join("")}</ul>
          ${r.notes ? `<div class="recipe-notes">${escapeHtml(r.notes)}</div>` : ""}
        </div>
      </div>
      <div class="item-actions">
        <button class="add-to-grocery-btn" aria-label="Add ingredients to grocery list">🛒</button>
        <button class="del-btn" aria-label="Delete">✕</button>
      </div>
    `;
    div.querySelector(".content").addEventListener("click", () => {
      div.querySelector(".recipe-details").classList.toggle("hidden");
    });
    div.querySelector(".add-to-grocery-btn").addEventListener("click", e => {
      e.stopPropagation();
      addRecipeIngredientsToGrocery(r);
    });
    div.querySelector(".del-btn").addEventListener("click", e => {
      e.stopPropagation();
      data.recipes = data.recipes.filter(x => x.id !== r.id);
      saveData();
      renderRecipes();
    });
    el.appendChild(div);
  });
}

// ---------- WORKOUTS ----------
let workoutMode = "quick";
document.querySelectorAll(".mode-toggle").forEach(btn => {
  btn.addEventListener("click", () => setWorkoutMode(btn.dataset.mode));
});

document.getElementById("workoutQuickForm").addEventListener("submit", e => {
  e.preventDefault();
  const type = document.getElementById("quickType").value.trim();
  const duration = document.getElementById("quickDuration").value;
  if (!type || !duration) return;
  data.workouts.unshift({
    id: uid(),
    date: todayStr(),
    time: timeStr(),
    mode: "quick",
    name: type,
    duration: Number(duration),
    feel: document.getElementById("quickFeel").value,
    notes: document.getElementById("quickNotes").value.trim()
  });
  saveData();
  e.target.reset();
  document.getElementById("quickFeel").value = "🙂 Good";
  showToast(`${type} logged 💪`);
  renderAll();
});

function addExerciseRow(exercise) {
  const wrap = document.getElementById("exerciseRows");
  const row = document.createElement("div");
  row.className = "exercise-row";
  row.innerHTML = `
    <input type="text" class="ex-name" placeholder="Exercise (e.g. Squat)" value="${exercise ? escapeHtml(exercise.name) : ""}" />
    <div class="sets-row">
      <input type="number" class="ex-sets" placeholder="Sets" min="1" value="${exercise ? exercise.sets : 3}" />
      <input type="number" class="ex-reps" placeholder="Reps" min="1" value="${exercise ? exercise.reps : 10}" />
      <input type="number" class="ex-weight" placeholder="Weight (lb)" min="0" value="${exercise && exercise.weight ? exercise.weight : ""}" />
    </div>
    <button type="button" class="remove-ex">Remove</button>
  `;
  row.querySelector(".remove-ex").addEventListener("click", () => row.remove());
  wrap.appendChild(row);
}

function setWorkoutMode(mode) {
  workoutMode = mode;
  document.querySelectorAll(".mode-toggle").forEach(b => b.classList.toggle("active", b.dataset.mode === mode));
  document.getElementById("workoutQuickForm").classList.toggle("hidden", mode !== "quick");
  document.getElementById("workoutDetailedForm").classList.toggle("hidden", mode !== "detailed");
}

function duplicateWorkout(w) {
  if (w.mode === "quick") {
    setWorkoutMode("quick");
    document.getElementById("quickType").value = w.name;
    document.getElementById("quickDuration").value = w.duration;
    document.getElementById("quickFeel").value = w.feel;
    document.getElementById("quickNotes").value = w.notes || "";
  } else {
    setWorkoutMode("detailed");
    document.getElementById("detailedName").value = w.name;
    document.getElementById("exerciseRows").innerHTML = "";
    w.exercises.forEach(ex => addExerciseRow(ex));
  }
  showToast("Loaded — review & tap Log Workout");
  document.querySelector("#view-workouts .card").scrollIntoView({ behavior: "smooth", block: "start" });
}

document.getElementById("addExerciseBtn").addEventListener("click", () => addExerciseRow());

document.getElementById("workoutDetailedForm").addEventListener("submit", e => {
  e.preventDefault();
  const name = document.getElementById("detailedName").value.trim();
  if (!name) return;
  const exercises = [];
  document.querySelectorAll("#exerciseRows .exercise-row").forEach(row => {
    const exName = row.querySelector(".ex-name").value.trim();
    if (!exName) return;
    exercises.push({
      name: exName,
      sets: Number(row.querySelector(".ex-sets").value) || 0,
      reps: Number(row.querySelector(".ex-reps").value) || 0,
      weight: Number(row.querySelector(".ex-weight").value) || 0
    });
  });
  if (!exercises.length) { showToast("Add at least one exercise"); return; }
  data.workouts.unshift({
    id: uid(),
    date: todayStr(),
    time: timeStr(),
    mode: "detailed",
    name,
    exercises
  });
  saveData();
  document.getElementById("detailedName").value = "";
  document.getElementById("exerciseRows").innerHTML = "";
  addExerciseRow();
  showToast(`${name} logged 💪`);
  renderAll();
});

// seed one exercise row on load
addExerciseRow();

function renderWorkouts() {
  const el = document.getElementById("workoutsList");
  el.innerHTML = "";
  if (!data.workouts.length) {
    el.innerHTML = `<div class="empty-state">No workouts logged yet — you've got this.</div>`;
    return;
  }
  data.workouts.slice(0, 30).forEach(w => {
    const div = document.createElement("div");
    div.className = "list-item";
    let meta;
    if (w.mode === "quick") {
      meta = `${w.duration} min · ${w.feel}${w.notes ? " · " + escapeHtml(w.notes) : ""}`;
    } else {
      meta = w.exercises.map(ex => `${ex.name} ${ex.sets}×${ex.reps}${ex.weight ? ` @${ex.weight}lb` : ""}`).join(", ");
    }
    div.innerHTML = `
      <div class="icon">${w.mode === "quick" ? "⚡" : "🏋️"}</div>
      <div class="content">
        <div class="title">${escapeHtml(w.name)}</div>
        <div class="meta">${friendlyDate(w.date)} · ${w.time} · ${meta}</div>
        <input type="date" class="edit-date-input hidden" value="${w.date}" />
      </div>
      <div class="item-actions">
        <button class="date-btn" aria-label="Change date">📅</button>
        <button class="dup-btn" aria-label="Duplicate">⧉</button>
        <button class="del-btn" aria-label="Delete">✕</button>
      </div>
    `;
    div.querySelector(".date-btn").addEventListener("click", () => {
      const input = div.querySelector(".edit-date-input");
      input.classList.toggle("hidden");
      if (!input.classList.contains("hidden")) input.focus();
    });
    div.querySelector(".edit-date-input").addEventListener("change", e => {
      if (!e.target.value) return;
      w.date = e.target.value;
      saveData();
      renderAll();
    });
    div.querySelector(".dup-btn").addEventListener("click", () => duplicateWorkout(w));
    div.querySelector(".del-btn").addEventListener("click", () => {
      data.workouts = data.workouts.filter(x => x.id !== w.id);
      saveData();
      renderAll();
    });
    el.appendChild(div);
  });
}

// ---------- HOME ----------
function computeStreak() {
  const daysWithActivity = new Set();
  data.meals.forEach(m => daysWithActivity.add(m.date));
  data.workouts.forEach(w => daysWithActivity.add(w.date));

  let streak = 0;
  let cursor = new Date();
  while (true) {
    const ds = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}-${String(cursor.getDate()).padStart(2, "0")}`;
    if (daysWithActivity.has(ds)) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

function renderHome() {
  document.getElementById("streakNum").textContent = computeStreak();
  const today = todayStr();
  const todaysMeals = data.meals.filter(m => m.date === today);
  document.getElementById("homeMealsCount").textContent = todaysMeals.length;
  document.getElementById("homeCaloriesCount").textContent = todaysMeals.reduce((sum, m) => sum + (m.calories || 0), 0).toLocaleString();
  document.getElementById("homeWorkoutsCount").textContent = data.workouts.filter(w => w.date === today).length;
  document.getElementById("homeGroceryCount").textContent = data.grocery.filter(g => !g.checked).length;

  const recentEl = document.getElementById("homeRecentList");
  const items = [
    ...data.meals.map(m => ({ ts: `${m.date}T${m.time}`, date: m.date, time: m.time, icon: mealTypeIcon(m.type), title: m.name, meta: m.type })),
    ...data.workouts.map(w => ({
      ts: `${w.date}T${w.time}`, date: w.date, time: w.time,
      icon: w.mode === "quick" ? "⚡" : "🏋️", title: w.name,
      meta: w.mode === "quick" ? `${w.duration} min` : "Strength"
    }))
  ].sort((a, b) => (a.ts < b.ts ? 1 : -1)).slice(0, 8);

  recentEl.innerHTML = "";
  if (!items.length) {
    recentEl.innerHTML = `<div class="empty-state">Log a meal or workout to see it here.</div>`;
    return;
  }
  items.forEach(it => {
    const div = document.createElement("div");
    div.className = "list-item";
    div.innerHTML = `
      <div class="icon">${it.icon}</div>
      <div class="content">
        <div class="title">${escapeHtml(it.title)}</div>
        <div class="meta">${friendlyDate(it.date)} · ${it.time} · ${it.meta}</div>
      </div>
    `;
    recentEl.appendChild(div);
  });
}

// ---------- Utils ----------
function escapeHtml(str) {
  const d = document.createElement("div");
  d.textContent = str;
  return d.innerHTML;
}

// ---------- Render all ----------
function renderAll() {
  renderHome();
  renderFavorites();
  renderMeals();
  renderGrocery();
  renderRecipes();
  renderWorkouts();
}

renderHeaderDate();
renderAll();

// ---------- Service worker ----------
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("service-worker.js").catch(() => {});
  });
}
