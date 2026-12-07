// useId: 칸마다 겹치지 않는 고유 id를 만들어 줍니다. ComponentProps<"input">은 <input>이 받는 모든 속성의 타입입니다.
import { useId, type ComponentProps, type ReactNode } from "react";

import styles from "./admin-kit.module.css";

// 모든 입력칸이 공통으로 받는 값입니다.
type Common = {
  // 칸 위에 보이는 이름표(placeholder로 대신하지 않고 항상 label을 둡니다)
  label: string;
  /** 무엇이 잘못됐고 어떻게 고치는지. 있으면 aria-invalid와 aria-describedby로 칸에 잇습니다. */
  error?: string;
  // 입력 방법 등 미리 알려 주는 도움말
  hint?: string;
};

/** 오류·도움말 문구 id를 칸에 잇는 속성. 오류가 있는 칸에만 aria-invalid를 붙입니다. */
function describe(id: string, error?: string, hint?: string) {
  // 있는 문구의 id만 모아 공백으로 잇습니다(예: "name-error name-hint").
  const ids = [error ? `${id}-error` : null, hint ? `${id}-hint` : null].filter(Boolean).join(" ");
  return {
    // 오류가 있을 때만 "잘못된 입력"이라고 알립니다(undefined면 속성 자체가 붙지 않습니다).
    "aria-invalid": error ? true : undefined,
    // 이 칸이 어떤 문구와 연결되는지 알려, 칸에 초점이 오면 화면 읽기 프로그램이 그 문구도 읽습니다.
    "aria-describedby": ids || undefined,
  } as const;
}

// 도움말과 오류 문구를 그립니다. 위 describe()가 가리키는 id와 같은 id를 붙입니다.
function Messages({ id, error, hint }: { id: string; error?: string; hint?: string }) {
  return (
    <>
      {hint ? (
        <span id={`${id}-hint`} className={styles.hint}>
          {hint}
        </span>
      ) : null}
      {error ? (
        <span id={`${id}-error`} className={styles.error}>
          {error}
        </span>
      ) : null}
    </>
  );
}

// 한 줄 입력칸. 나머지 속성(type, value, onChange 등)은 ...props로 받아 <input>에 그대로 넘깁니다.
export function TextField({ label, error, hint, id, ...props }: Common & ComponentProps<"input">) {
  const generated = useId();
  const fieldId = id ?? generated;
  return (
    <div className={styles.field}>
      {/* htmlFor와 id가 같으면 라벨을 눌러도 칸에 초점이 갑니다 */}
      <label htmlFor={fieldId} className={styles.label}>
        {label}
      </label>
      <input id={fieldId} className={styles.input} {...describe(fieldId, error, hint)} {...props} />
      <Messages id={fieldId} error={error} hint={hint} />
    </div>
  );
}

// 여러 줄 입력칸. TextField와 같은 구조에 <textarea>만 다릅니다.
export function TextArea({
  label,
  error,
  hint,
  id,
  ...props
}: Common & ComponentProps<"textarea">) {
  const generated = useId();
  const fieldId = id ?? generated;
  return (
    <div className={styles.field}>
      <label htmlFor={fieldId} className={styles.label}>
        {label}
      </label>
      <textarea
        id={fieldId}
        className={styles.input}
        {...describe(fieldId, error, hint)}
        {...props}
      />
      <Messages id={fieldId} error={error} hint={hint} />
    </div>
  );
}

// 드롭다운 선택칸. 선택지(<option>)는 children으로 받습니다.
export function SelectField({
  label,
  error,
  hint,
  id,
  children,
  ...props
}: Common & ComponentProps<"select"> & { children: ReactNode }) {
  const generated = useId();
  const fieldId = id ?? generated;
  return (
    <div className={styles.field}>
      <label htmlFor={fieldId} className={styles.label}>
        {label}
      </label>
      <select id={fieldId} className={styles.input} {...describe(fieldId, error, hint)} {...props}>
        {children}
      </select>
      <Messages id={fieldId} error={error} hint={hint} />
    </div>
  );
}

// 제네릭 T: 선택지 값의 종류(예: "cake" | "tart")입니다. 이렇게 하면 labels·value가 같은 종류만 받도록 타입이 맞춰집니다.
type ChipGroupProps<T extends string> = {
  // 묶음 제목(fieldset의 legend)
  legend: string;
  // 고를 수 있는 값들(화면에 보이는 순서)
  options: readonly T[];
  // 값마다 보여 줄 글
  labels: Record<T, string>;
  // 지금 선택된 값들
  value: readonly T[];
  // 선택이 바뀌면 새 목록을 부모에게 알립니다
  onChange: (next: T[]) => void;
  // 폼 제출 때 쓰는 이름
  name: string;
};

/** 여러 개 고르기: 체크박스를 알약 칩으로 보여 줍니다(키보드·화면 읽기는 체크박스 그대로). */
export function ChipGroup<T extends string>({
  legend,
  options,
  labels,
  value,
  onChange,
  name,
}: ChipGroupProps<T>) {
  return (
    // fieldset + legend: 관련된 체크박스들을 한 묶음으로 알려 주는 네이티브 요소입니다.
    <fieldset className={styles.fieldset}>
      <legend className={styles.label}>{legend}</legend>
      <div className={styles.chips}>
        {options.map((option) => (
          // label로 감싸면 글자를 눌러도 체크박스가 눌립니다
          <label key={option} className={styles.chip}>
            <input
              type="checkbox"
              name={name}
              value={option}
              checked={value.includes(option)}
              onChange={(event) =>
                onChange(
                  event.target.checked
                    ? // 체크됨: options 순서를 지키면서 "방금 고른 것 + 이미 고른 것"만 남깁니다
                      options.filter((item) => item === option || value.includes(item))
                    : // 해제됨: 선택 목록에서 이 값만 뺍니다
                      value.filter((item) => item !== option),
                )
              }
            />
            <span>{labels[option]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
