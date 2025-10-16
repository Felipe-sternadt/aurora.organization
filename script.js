document.addEventListener("DOMContentLoaded", () => {
  /* ---------- Background Particles ---------- */
  const canvas = document.getElementById("bgCanvas");
  if (canvas) {
    const ctx = canvas.getContext("2d");
    canvas.width = innerWidth;
    canvas.height = innerHeight;

    const particles = [];
    const particleCount = 80;

    class Particle {
      constructor() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        this.radius = Math.random() * 2 + 1;
        this.speedX = Math.random() * 0.8 - 0.4;
        this.speedY = Math.random() * 0.8 - 0.4;
      }
      draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(0,217,255,0.6)";
        ctx.fill();
      }
      update(mouse) {
        this.x += this.speedX;
        this.y += this.speedY;
        if (this.x < 0 || this.x > canvas.width) this.speedX *= -1;
        if (this.y < 0 || this.y > canvas.height) this.speedY *= -1;

        const dx = this.x - mouse.x;
        const dy = this.y - mouse.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 100) {
          this.x += dx / dist;
          this.y += dy / dist;
        }
        this.draw();
      }
    }

    const mouse = { x: 0, y: 0 };
    window.addEventListener("mousemove", e => { mouse.x = e.x; mouse.y = e.y; });
    for (let i = 0; i < particleCount; i++) particles.push(new Particle());

    function animate() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach(p => p.update(mouse));
      requestAnimationFrame(animate);
    }
    animate();
    window.addEventListener("resize", () => {
      canvas.width = innerWidth;
      canvas.height = innerHeight;
    });
  }

  /* ---------- Página Inicial ---------- */
  const startBtn = document.getElementById("startBtn");
  const music = document.getElementById("bgMusic");
  if (startBtn) {
    startBtn.addEventListener("click", () => {
      music.volume = 0.3;
      music.play();
      document.body.classList.add("fade-out");
      setTimeout(() => (window.location.href = "planner.html"), 1200);
    });
  }

  /* ---------- Planner Inteligente ---------- */
  if (document.body.classList.contains("planner-page")) {
    const tasks = [];
    const addBtn = document.getElementById("addTaskBtn");
    const list = document.getElementById("tasksList");
    const scheduleBtn = document.getElementById("generateScheduleBtn");
    const scheduleSection = document.getElementById("scheduleSection");
    const scheduleList = document.getElementById("scheduleList");

    addBtn.addEventListener("click", () => {
      const name = document.getElementById("taskName").value.trim();
      const weight = parseInt(document.getElementById("taskWeight").value);
      const deadline = document.getElementById("taskDeadline").value;
      if (!name || !weight) return alert("Preencha o nome e o peso!");

      tasks.push({ name, weight, deadline });
      renderTasks();
    });

    function renderTasks() {
      list.innerHTML = "";
      tasks.forEach((t, i) => {
        const div = document.createElement("div");
        div.className = "task-card";
        div.innerHTML = `<div><strong>${t.name}</strong><br>Peso: ${t.weight}${t.deadline ? " | Prazo: " + t.deadline : ""}</div>
        <button class="cta small remove-btn" data-index="${i}">✕</button>`;
        list.appendChild(div);
      });
      document.querySelectorAll(".remove-btn").forEach(btn =>
        btn.addEventListener("click", e => {
          const i = e.target.dataset.index;
          tasks.splice(i, 1);
          renderTasks();
        })
      );
    }

    scheduleBtn.addEventListener("click", () => {
      if (tasks.length === 0) return alert("Adicione tarefas primeiro!");
      const sorted = [...tasks].sort((a, b) => b.weight - a.weight);
      scheduleList.innerHTML = "";
      let current = 8 * 60;
      sorted.forEach((t, i) => {
        const dur = 45 + t.weight * 10;
        const start = `${Math.floor(current / 60)}:${String(current % 60).padStart(2, "0")}`;
        current += dur;
        const li = document.createElement("li");
        li.innerHTML = `<strong>${t.name}</strong> — ${dur}min (Início: ${start})`;
        scheduleList.appendChild(li);
        if (i % 2 === 1) {
          const breakLi = document.createElement("li");
          breakLi.innerHTML = `<em>Pausa de 10 min</em>`;
          scheduleList.appendChild(breakLi);
          current += 10;
        }
      });
      const sleep = document.createElement("li");
      sleep.innerHTML = `<strong>Descanso</strong> após ${Math.floor(current / 60)}h`;
      scheduleList.appendChild(sleep);
      scheduleSection.hidden = false;
    });
  }

  /* ---------- Kanban ---------- */
  if (document.body.classList.contains("kanban-page")) {
    const taskInput = document.getElementById("taskInput");
    const addTaskBtn = document.getElementById("addTaskBtn");
    const columns = document.querySelectorAll(".task-area");

    const tasks = JSON.parse(localStorage.getItem("tasks")) || { todo: [], progress: [], done: [] };
    renderTasks();

    addTaskBtn?.addEventListener("click", () => {
      const text = taskInput.value.trim();
      if (!text) return;
      tasks.todo.push(text);
      taskInput.value = "";
      saveAndRender();
    });

    function renderTasks() {
      columns.forEach(col => {
        const status = col.id;
        col.innerHTML = "";
        tasks[status].forEach((taskText, index) => {
          const task = document.createElement("div");
          task.classList.add("task");
          task.setAttribute("draggable", "true");
          task.innerHTML = `
            ${taskText}
            <button class="delete-btn" title="Excluir">✕</button>
          `;
          task.querySelector(".delete-btn").addEventListener("click", () => {
            tasks[status].splice(index, 1);
            saveAndRender();
          });
          col.appendChild(task);
          enableDrag(task, status, index);
        });
      });
    }

    function enableDrag(task, fromStatus, fromIndex) {
      task.addEventListener("dragstart", e => {
        e.dataTransfer.setData("text/plain", JSON.stringify({ fromStatus, fromIndex }));
      });
    }

    columns.forEach(col => {
      col.addEventListener("dragover", e => e.preventDefault());
      col.addEventListener("drop", e => {
        const { fromStatus, fromIndex } = JSON.parse(e.dataTransfer.getData("text/plain"));
        const toStatus = col.id;
        const [moved] = tasks[fromStatus].splice(fromIndex, 1);
        tasks[toStatus].push(moved);
        saveAndRender();
      });
    });

    function saveAndRender() {
      localStorage.setItem("tasks", JSON.stringify(tasks));
      renderTasks();
    }
  }
});
