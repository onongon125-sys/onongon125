"use strict";

const patients = [];
const form = document.querySelector("#patient-form");
const patientList = document.querySelector("#patient-list");
const searchInput = document.querySelector("#patient-search");
const statusFilter = document.querySelector("#status-filter");
const formMessage = document.querySelector("#form-message");
const emptyState = document.querySelector("#empty-state");

const today = new Date();
const todayISO = new Date(today.getTime() - today.getTimezoneOffset() * 60_000)
  .toISOString()
  .slice(0, 10);

document.querySelector('[name="visitDate"]').value = todayISO;
document.querySelector('[name="visitDate"]').min = todayISO;
document.querySelector('[name="birthDate"]').max = todayISO;
document.querySelector("#today-date").textContent = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
}).format(today);
document.querySelector("#current-year").textContent = String(today.getFullYear());

function formatDate(value) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00Z`));
}

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function createPatientRow(patient, index) {
  const row = document.createElement("tr");

  const patientCell = makeElement("td");
  patientCell.dataset.label = "Pasien";
  const patientInfo = makeElement("div", "patient-cell");
  const initials = patient.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
  patientInfo.append(makeElement("span", `patient-avatar tone-${index % 4}`, initials));
  const details = makeElement("span", "patient-details");
  details.append(
    makeElement("strong", "", patient.name),
    makeElement("span", "", `${patient.gender} · ${formatDate(patient.birthDate)}`),
  );
  patientInfo.append(details);
  patientCell.append(patientInfo);

  const complaintCell = makeElement("td", "complaint-cell", patient.complaint);
  complaintCell.dataset.label = "Keluhan";

  const visitCell = makeElement("td", "", formatDate(patient.visitDate));
  visitCell.dataset.label = "Tanggal kunjungan";

  const statusCell = makeElement("td");
  statusCell.dataset.label = "Status";
  statusCell.append(makeElement(
    "span",
    `status-pill${patient.status === "Selesai" ? " completed" : ""}`,
    patient.status,
  ));

  const actionCell = makeElement("td");
  actionCell.dataset.label = "Aksi";
  const deleteButton = makeElement("button", "delete-button", "×");
  deleteButton.type = "button";
  deleteButton.setAttribute("aria-label", `Hapus data ${patient.name}`);
  deleteButton.addEventListener("click", () => {
    const patientIndex = patients.findIndex((entry) => entry.id === patient.id);
    if (patientIndex !== -1) {
      patients.splice(patientIndex, 1);
      renderPatients();
    }
  });
  actionCell.append(deleteButton);

  row.append(patientCell, complaintCell, visitCell, statusCell, actionCell);
  return row;
}

function renderPatients() {
  const query = searchInput.value.trim().toLocaleLowerCase("id-ID");
  const selectedStatus = statusFilter.value;
  const filteredPatients = patients.filter((patient) => {
    const matchesQuery = [patient.name, patient.phone, patient.complaint]
      .some((value) => value.toLocaleLowerCase("id-ID").includes(query));
    const matchesStatus = selectedStatus === "Semua" || patient.status === selectedStatus;
    return matchesQuery && matchesStatus;
  });

  patientList.replaceChildren(...filteredPatients.map(createPatientRow));
  emptyState.hidden = filteredPatients.length > 0;
  if (patients.length > 0 && filteredPatients.length === 0) {
    emptyState.querySelector("strong").textContent = "Pasien tidak ditemukan";
    emptyState.lastElementChild.textContent = "Coba ubah kata pencarian atau filter status.";
  } else {
    emptyState.querySelector("strong").textContent = "Belum ada data pasien";
    emptyState.lastElementChild.textContent = "Tambahkan pasien melalui formulir di atas.";
  }
  document.querySelector("#patient-count").textContent =
    `Menampilkan ${filteredPatients.length} dari ${patients.length} pasien`;

  document.querySelector("#total-patients").textContent = String(patients.length);
  document.querySelector("#today-visits").textContent = String(
    patients.filter((patient) => patient.visitDate === todayISO).length,
  );
  document.querySelector("#waiting-patients").textContent = String(
    patients.filter((patient) => patient.status === "Menunggu").length,
  );
  document.querySelector("#completed-patients").textContent = String(
    patients.filter((patient) => patient.status === "Selesai").length,
  );
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  formMessage.textContent = "";
  formMessage.classList.remove("error");

  if (!form.reportValidity()) return;

  const formData = new FormData(form);
  const patient = {
    id: crypto.randomUUID(),
    name: String(formData.get("name")).trim(),
    birthDate: String(formData.get("birthDate")),
    gender: String(formData.get("gender")),
    phone: String(formData.get("phone")).trim(),
    visitDate: String(formData.get("visitDate")),
    status: String(formData.get("status")),
    complaint: String(formData.get("complaint")).trim(),
  };

  if (patient.birthDate > todayISO || patient.visitDate < todayISO) {
    formMessage.textContent = "Pastikan tanggal lahir dan kunjungan sudah benar.";
    formMessage.classList.add("error");
    return;
  }

  patients.unshift(patient);
  form.reset();
  document.querySelector('[name="visitDate"]').value = todayISO;
  renderPatients();
  formMessage.textContent = "Data pasien berhasil ditambahkan ke sesi ini.";
});

searchInput.addEventListener("input", renderPatients);
statusFilter.addEventListener("change", renderPatients);
renderPatients();
