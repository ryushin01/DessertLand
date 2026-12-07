// 브라우저에서 동작하는(훅·DOM 사용) 컴포넌트라는 표시입니다.
"use client";

// useId: 이 컴포넌트 인스턴스마다 겹치지 않는 고유 id를 만들어 줍니다(제목과 대화상자를 연결하는 데 씁니다).
import { useEffect, useId, useRef, type ReactNode } from "react";

import styles from "./admin-kit.module.css";

type ModalProps = {
  open: boolean;
  // 닫혔을 때 부모에게 알리는 함수
  onClose: () => void;
  // 대화상자 제목(화면 읽기 프로그램도 이 제목으로 대화상자를 소개합니다)
  title: string;
  children: ReactNode;
  closeLabel?: string;
};

/**
 * 전체 화면 검은 대화상자(원본 모바일 메뉴의 덮개). 네이티브 <dialog> showModal이라 바깥은 비활성(초점 가둠)이고,
 * Escape로 닫히며, 닫히면 열기 전에 초점이 있던 곳(트리거)으로 초점을 돌려줍니다.
 */
export function Modal({ open, onClose, title, children, closeLabel = "닫기" }: ModalProps) {
  // <dialog> 요소를 직접 다루기 위한 ref입니다(showModal·close는 요소의 메서드라서 필요합니다).
  const ref = useRef<HTMLDialogElement>(null);
  // 열기 직전에 초점이 있던 요소(예: 메뉴 버튼)를 기억해 두는 ref. 값이 바뀌어도 화면을 다시 그리지 않습니다.
  const triggerRef = useRef<HTMLElement | null>(null);
  const titleId = useId();

  // open 값이 바뀔 때마다 실제 <dialog>를 열거나 닫아 맞춥니다.
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      // 열기 전에 현재 초점이 있는 요소를 기억합니다(닫을 때 돌아가기 위해).
      triggerRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      // showModal: 화면 맨 위에 띄우고 바깥을 비활성으로 만듭니다(초점이 바깥으로 못 나갑니다).
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      // 제목 요소의 id로 이름을 붙여, 화면 읽기 프로그램이 "○○ 대화상자"라고 읽게 합니다.
      aria-labelledby={titleId}
      // 닫힘 이벤트: Escape·닫기 버튼 등 어떤 방법으로 닫혀도 실행됩니다.
      onClose={() => {
        // 부모의 open 상태도 false로 맞춥니다.
        onClose();
        // 초점을 열기 전 자리로 되돌립니다(키보드 사용자가 길을 잃지 않게).
        triggerRef.current?.focus();
      }}
    >
      {/* 열려 있을 때만 내용을 그립니다(닫힌 동안 불필요한 DOM을 두지 않음) */}
      {open ? (
        <div className={styles.dialogInner}>
          {/* dialog.close()를 부르면 위의 onClose가 이어서 실행됩니다 */}
          <button type="button" className={styles.dialogClose} onClick={() => ref.current?.close()}>
            {closeLabel}
          </button>
          <h2 id={titleId} className={styles.dialogTitle}>
            {title}
          </h2>
          {children}
        </div>
      ) : null}
    </dialog>
  );
}
