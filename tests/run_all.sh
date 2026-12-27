#!/bin/bash
# Полный прогон проверок. Запуск: bash tests/run_all.sh   (из корня пакета)
export LANG=C.UTF-8 LC_ALL=C.UTF-8 PLAYWRIGHT_BROWSERS_PATH=${PLAYWRIGHT_BROWSERS_PATH:-/opt/pw-browsers}
cd "$(dirname "$0")/.." || exit 1
python3 tests/make_test_images.py >/dev/null || { echo "не удалось создать тестовые картинки (нужны Pillow и numpy)"; exit 1; }
tot_p=0; tot_f=0
run(){ n="$1"; shift; out=$(timeout 200 "$@" 2>&1); p=$(echo "$out" | grep -c '^PASS'); f=$(echo "$out" | grep -c '^FAIL'); tot_p=$((tot_p+p)); tot_f=$((tot_f+f))
  printf '%-14s PASS %-3s FAIL %-3s' "$n" "$p" "$f"; echo "$out" | grep -q 'SKIP' && printf '  (пропущено: %s)' "$(echo "$out"|grep SKIP|head -1)"; echo; echo "$out" | grep '^FAIL' | sed 's/^/      /'; }
run smoke          node tests/smoke.js
run back           node tests/back.js
run app_back       node tests/app_back.js
run second_pass    node tests/second_pass.js
run frame_ratio    node tests/frame_ratio.js
run dup            node tests/dup.js
run cam_denied     node tests/cam_denied.js
run appearance     node tests/appearance.js
run cam_start      node tests/cam_start.js
run scan_quality   node tests/scan_quality.js
run native_bridge  node tests/native_bridge.js
run capture_res    node tests/capture_res.js
run sheet_find     node tests/sheet_find.js
run fabric_find    node tests/fabric_find.js
run auto_shot      node tests/auto_shot.js
run ocr_full       node tests/ocr_full.js
run small_text     node tests/small_text.js
run table_rules    node tests/table_rules.js
run fold_table     node tests/fold_table.js
run undo_redo      node tests/undo_redo.js
run ocr_zoom       node tests/ocr_zoom.js
run ocr_compare    node tests/ocr_compare.js
run dom_fit        node tests/dom_fit.js
run text_zoom      node tests/text_zoom.js
run export_select  node tests/export_select.js
run xlsx_table     node tests/xlsx_table.js
run sig_mode       node tests/sig_mode.js
run ocr_fixes      node tests/ocr_fixes.js
run autofocus      node tests/autofocus.js
run layout_true    node tests/layout_true.js
run ocr_layout     node tests/ocr_layout.js
run aspect         node tests/aspect.js
run pdf_bake       node tests/pdf_bake.js
run build          bash tests/build_test.sh
run apk_ocr        node tests/apk_ocr.js
run fold_real      node tests/fold_real.js
run share_target   node tests/share_target.js
run translate      node tests/translate.js
run photo_tr       node tests/photo_translate.js
run orient_hand    node tests/orient_hand.js
run lens_text      node tests/lens_text.js
run pdf_read       node tests/pdf_read.js
run shop_layout    node tests/shop_layout.js
run tap_focus      node tests/tap_focus.js
run licenses       node tests/licenses.js
run i18n           node tests/i18n.js
run lang_live      node tests/lang_live.js
run lang_nointl    node tests/lang_nointl.js
echo "ИТОГО: PASS $tot_p, FAIL $tot_f"; [ "$tot_f" -eq 0 ]
