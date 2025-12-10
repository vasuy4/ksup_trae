-- Таблица сотрудников
CREATE TABLE Employee (
   employee_id          INT                  NOT NULL PRIMARY KEY,
   fio                  VARCHAR(100)         NOT NULL,
   email                VARCHAR(100)         NOT NULL,
   phone                VARCHAR(11)          NOT NULL,
   hire_date            DATETIME             NOT NULL,
   active               BIT                  NOT NULL,
   role                 VARCHAR(50)          NOT NULL DEFAULT 'Исполнитель',
   password_hash        VARCHAR(255)         NOT NULL
);

-- Таблица статусов задач
CREATE TABLE Status (
   status_id            INT                  NOT NULL PRIMARY KEY,
   name                 VARCHAR(100)         NOT NULL
);

-- Таблица отчётов
CREATE TABLE Report (
   report_id            INT                  NOT NULL PRIMARY KEY,
   report_type          VARCHAR(100)         NOT NULL,
   period_start         DATETIME             NOT NULL,
   period_end           DATETIME             NOT NULL,
   created_at           DATETIME             NOT NULL,
   file_url             VARCHAR(2048)        NOT NULL
);

-- Таблица проектов
CREATE TABLE Project (
   project_id           INT                  NOT NULL PRIMARY KEY,
   report_id            INT                  NULL REFERENCES Report(report_id),
   name                 VARCHAR(100)         NOT NULL,
   description          VARCHAR(1024)        NOT NULL,
   budget_plan          DECIMAL              NOT NULL,
   budget_fact          DECIMAL              NOT NULL,
   start_plan           DATETIME             NOT NULL,
   end_plan             DATETIME             NOT NULL,
   start_actual         DATETIME             NULL,
   end_actual           DATETIME             NULL,
   priority             INT                  NOT NULL,
   is_archived          BIT                  NOT NULL DEFAULT 0
);

-- Таблица задач
CREATE TABLE Task (
   task_id              INT                  NOT NULL PRIMARY KEY,
   project_id           INT                  NULL REFERENCES Project(project_id),
   status_id            INT                  NULL REFERENCES Status(status_id),
   name                 VARCHAR(100)         NOT NULL,
   description          VARCHAR(1024)        NOT NULL,
   priority             INT                  NOT NULL,
   start_plan           DATETIME             NOT NULL,
   end_plan             DATETIME             NOT NULL,
   effort_plan          FLOAT                NOT NULL,
   start_actual         DATETIME             NULL,
   end_actual           DATETIME             NULL
);

-- Таблица назначений сотрудников на задачи
CREATE TABLE Assignment (
   assignment_id        INT                  NOT NULL PRIMARY KEY,
   employee_id          INT                  NULL REFERENCES Employee(employee_id),
   task_id              INT                  NULL REFERENCES Task(task_id),
   role_on_task         VARCHAR(100)         NOT NULL,
   allocation_pct       INT                  NOT NULL,
   hourly_rate          DECIMAL              NOT NULL,
   date_from            DATETIME             NOT NULL,
   date_to              DATETIME             NOT NULL
);

-- Таблица учёта трудозатрат
CREATE TABLE Time_entry (
   time_entry_id        INT                  NOT NULL PRIMARY KEY,
   assignment_id        INT                  NULL REFERENCES Assignment(assignment_id),
   work_date            DATETIME             NOT NULL,
   hours                FLOAT                NOT NULL,
   comment              VARCHAR(1024)        NOT NULL
);

-- Начальные данные статусов задач
INSERT INTO Status (status_id, name) VALUES
  (1, 'Создана'),
  (2, 'В работе'),
  (3, 'На проверке'),
  (4, 'Завершена');