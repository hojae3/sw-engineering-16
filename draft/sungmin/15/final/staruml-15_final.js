(function (D) {
  var F = app.factory, P = app.project.getProject(), bad = [], made = [];
  var M = F.createModel({ id: "UMLModel", parent: P, modelInitializer: function (m) { m.name = D.model; } });
  var splitSt = function (n) {
    var r1 = /^«(.+?)»\s*(.+)$/.exec(n);
    if (r1) return { name: r1[2], st: r1[1] };
    var r2 = /^(.*?)\s*«(.+?)»$/.exec(n);
    return r2 ? { name: r2[1], st: r2[2] } : { name: n, st: "" };
  };

  // 1. UseCase Diagram
  (function () {
    var U = D.uc, actorModel = {}, ucModel = {}, assoc = {}, relModel = {};
    Object.keys(U.actors).forEach(function (n) {
      var a = splitSt(n);
      actorModel[n] = F.createModel({ id: "UMLActor", parent: M, modelInitializer: function (m) { m.name = a.name; if (a.st) m.stereotype = a.st; } });
    });
    U.ucs.forEach(function (u) {
      ucModel[u[0]] = F.createModel({ id: "UMLUseCase", parent: M, modelInitializer: function (m) { m.name = u[1]; } });
    });
    var ucName = {}, ucActors = {};
    U.ucs.forEach(function (u) { ucName[u[0]] = u[1]; ucActors[u[0]] = u[2]; });
    var subject = F.createModel({ id: "UMLUseCaseSubject", parent: M, modelInitializer: function (m) { m.name = "징검다리"; } });
    var UW = 220, UH = 50, GAP = 85, SX = 250, SW = 420, MX = SX + SW / 2, AH = 80;
    U.dias.forEach(function (G) {
      var d = F.createDiagram({ id: "UMLUseCaseDiagram", parent: M, diagramInitializer: function (x) { x.name = G.name; } });
      var H = 70 + G.ucs.length * GAP;
      try {
        var sv = F.createViewOf({ model: subject, diagram: d, x: SX, y: 30 });
        app.engine.setProperty(sv, "width", SW);
        app.engine.setProperty(sv, "height", H);
      } catch (err) { bad.push(G.name + " 시스템 경계: " + err); }
      var ucV = {};
      G.ucs.forEach(function (k, i) {
        var cy = 80 + i * GAP + UH / 2;
        var v = F.createViewOf({ model: ucModel[k], diagram: d, x: MX - UW / 2, y: cy - UH / 2 });
        app.engine.setProperty(v, "width", UW);
        app.engine.setProperty(v, "height", UH);
        ucV[k] = v;
      });
      var used = [];
      G.ucs.forEach(function (k) { ucActors[k].forEach(function (a) { if (used.indexOf(a) < 0) used.push(a); }); });
      var put = function (list, x) {
        var r = {};
        list.forEach(function (a, i) {
          var cy = 30 + H * (i + 1) / (list.length + 1);
          r[a] = F.createViewOf({ model: actorModel[a], diagram: d, x: x, y: cy - AH / 2 });
        });
        return r;
      };
      var aV = put(used.filter(function (a) { return U.actors[a] === "L"; }), 80);
      var rV = put(used.filter(function (a) { return U.actors[a] === "R"; }), SX + SW + 110);
      Object.keys(rV).forEach(function (a) { aV[a] = rV[a]; });
      G.ucs.forEach(function (k) {
        ucActors[k].forEach(function (a) {
          var key = a + "|" + k;
          try {
            if (!assoc[key]) assoc[key] = F.createModelAndView({ id: "UMLAssociation", parent: M, diagram: d, tailView: aV[a], headView: ucV[k], tailModel: actorModel[a], headModel: ucModel[k] }).model;
            else if (!F.createViewOf({ model: assoc[key], diagram: d })) throw "뷰 없음";
          } catch (err) { bad.push(G.name + " 연관선 " + a + " - " + ucName[k] + ": " + err); }
        });
      });
      (U.rel || []).forEach(function (r) {
        if (!ucV[r.from] || !ucV[r.to]) return;
        var key = r.from + ">" + r.to;
        try {
          if (!relModel[key]) relModel[key] = F.createModelAndView({ id: r.kind, parent: ucModel[r.from], diagram: d, tailView: ucV[r.from], headView: ucV[r.to], tailModel: ucModel[r.from], headModel: ucModel[r.to] }).model;
          else if (!F.createViewOf({ model: relModel[key], diagram: d })) throw "뷰 없음";
        } catch (err) { bad.push(G.name + " " + r.kind + ": " + err); }
      });
    });
    made.push("유스케이스 " + U.dias.length + "장");
  })();

  // 2. Sequence Diagram
  (function () {
    var S = D.seq, NAMES = S.names, ACTORS = S.actors || [], EV = S.ev, N = NAMES.length;
    var SORT = { s: "synchCall", a: "asynchCall", r: "reply" };
    var X0 = 90, DX = 200, LW = 160, Y0 = 40, TOP = 130, STEP = 34;
    var cx = function (i) { return X0 + i * DX + LW / 2; };
    var cnt = { msg: 0, frag: 0, note: 0 };
    var y = TOP;
    EV.forEach(function (e) {
      e.y = y;
      var k = e[0];
      if (k === "m" || k === "found") y += STEP;
      else if (k === "self") y += STEP + 16;
      else if (k === "note") y += 30;
      else if (k === "end") y += 14;
      else y += 30;
    });
    var H = y + 60;
    var d = F.createDiagram({ id: "UMLSequenceDiagram", parent: M, diagramInitializer: function (dd) { dd.name = S.name; dd.showSequenceNumber = false; } });
    var I = d._parent;
    app.engine.setProperty(I, "name", S.name);
    if (I._parent && I._parent instanceof type.UMLCollaboration) app.engine.setProperty(I._parent, "name", S.name);
    var asView = function (v) { return (v instanceof type.View) ? v : d.getViewOf(v); };
    var LV = NAMES.map(function (raw, i) {
      var a = splitSt(raw);
      var isActor = ACTORS.indexOf(a.name) >= 0;
      var repAttr = null;
      if (isActor) {
        try {
          var act = F.createModel({ id: "UMLActor", parent: M, modelInitializer: function (m) { m.name = a.name; if (a.st) m.stereotype = a.st; } });
          var col = (I._parent && I._parent instanceof type.UMLCollaboration) ? I._parent : I;
          repAttr = F.createModel({ id: "UMLAttribute", parent: col, field: "attributes", modelInitializer: function (m) { m.name = a.name; m.type = act; } });
        } catch (err) { bad.push("액터 " + a.name + " represent 설정: " + err); }
      }
      var v = asView(F.createModelAndView({ id: "UMLLifeline", parent: I, diagram: d, x1: X0 + i * DX, y1: Y0, x2: X0 + i * DX + LW, y2: H, modelInitializer: function (m) { m.name = a.name; if (a.st) m.stereotype = a.st; if (repAttr) m.represent = repAttr; } }));
      if (isActor && v) {
        try { app.engine.setProperty(v, "stereotypeDisplay", "icon"); } catch (e) {}
      }
      return v;
    });
    var lp = function (i) { return LV[i].linePart || LV[i]; };
    var frags = [], stack = [];
    EV.forEach(function (e) {
      var k = e[0];
      if (k === "alt" || k === "loop" || k === "opt" || k === "break" || k === "par") {
        var nf = { op: k, guards: [e[1]], ys: [e.y], depth: stack.length, order: frags.length };
        stack.push(nf);
        frags.push(nf);
      } else if (k === "else" || k === "and") {
        var t = stack[stack.length - 1];
        t.guards.push(e[1]);
        t.ys.push(e.y);
      } else if (k === "end") {
        stack.pop().endY = e.y;
      }
    });
    frags.sort(function (a, b) { return a.depth - b.depth || a.order - b.order; });
    frags.forEach(function (f) {
      var x1 = X0 - 50 + f.depth * 10, x2 = X0 + (N - 1) * DX + LW + 50 - f.depth * 10, fTop = f.ys[0] - 22, fBottom = f.endY + 6;
      try {
        var fv = asView(F.createModelAndView({ id: "UMLCombinedFragment", parent: I, diagram: d, x1: x1, y1: fTop, x2: x2, y2: fBottom, modelInitializer: function (m) { m.interactionOperator = f.op; m.name = ""; } }));
        var fm = fv.model;
        if (fm.name) app.engine.setProperty(fm, "name", "");
        if (fm.operands && fm.operands[0]) app.engine.setProperty(fm.operands[0], "guard", f.guards[0]);
        for (var i = 1; i < f.guards.length; i++) {
          F.createModel({ id: "UMLInteractionOperand", parent: fm, field: "operands", modelInitializer: function (m) { m.guard = f.guards[i]; } });
        }
        app.engine.setProperty(fv, "left", x1);
        app.engine.setProperty(fv, "top", fTop);
        app.engine.setProperty(fv, "width", x2 - x1);
        app.engine.setProperty(fv, "height", fBottom - fTop);
        var ovs = (fv.containedViews || []).concat(fv.subViews || []).filter(function (v) { return v instanceof type.UMLInteractionOperandView; });
        ovs = ovs.filter(function (v, j) { return ovs.indexOf(v) === j; });
        if (ovs.length === f.guards.length) {
          for (var j = 0; j < ovs.length; j++) {
            var oTop = j === 0 ? fTop + 20 : f.ys[j] - 8;
            var oBottom = j + 1 < f.ys.length ? f.ys[j + 1] - 8 : fBottom;
            app.engine.setProperty(ovs[j], "left", x1);
            app.engine.setProperty(ovs[j], "top", oTop);
            app.engine.setProperty(ovs[j], "width", x2 - x1);
            app.engine.setProperty(ovs[j], "height", oBottom - oTop);
          }
        } else if (f.guards.length > 1) bad.push(f.op + " [" + f.guards.join(" | ") + "] : 구획선을 y=" + f.ys.slice(1).join(", ") + " 위치로 드래그");
        cnt.frag++;
      } catch (err) { bad.push(f.op + " [" + f.guards.join(" | ") + "] : " + err); }
    });
    var setEnds = function (mv, src, tgt) {
      var mm = mv && mv.model;
      if (!mm) return;
      if (src && mm.source !== src) app.engine.setProperty(mm, "source", src);
      if (tgt && mm.target !== tgt) app.engine.setProperty(mm, "target", tgt);
    };
    EV.forEach(function (e) {
      var k = e[0];
      try {
        if (k === "m") {
          var src = LV[e[1]].model, tgt = LV[e[2]].model;
          setEnds(asView(F.createModelAndView({ id: "UMLMessage", parent: I, diagram: d, tailView: lp(e[1]), headView: lp(e[2]), x1: cx(e[1]), y1: e.y, x2: cx(e[2]), y2: e.y, modelInitializer: function (m) { m.name = e[3]; m.messageSort = SORT[e[4]]; m.source = src; m.target = tgt; } })), src, tgt);
          cnt.msg++;
        } else if (k === "self") {
          var me = LV[e[1]].model, sv = null;
          try {
            sv = F.createModelAndView({ id: "UMLMessage", parent: I, diagram: d, tailView: lp(e[1]), headView: lp(e[1]), x1: cx(e[1]), y1: e.y, x2: cx(e[1]), y2: e.y + 16, modelInitializer: function (m) { m.name = e[2]; m.messageSort = "synchCall"; m.source = me; m.target = me; } });
          } catch (err1) {
            sv = F.createModelAndView({ id: "UMLSelfMessage", parent: I, diagram: d, tailView: lp(e[1]), headView: lp(e[1]), x1: cx(e[1]), y1: e.y, x2: cx(e[1]), y2: e.y + 16, modelInitializer: function (m) { m.name = e[2]; m.source = me; m.target = me; } });
          }
          setEnds(asView(sv), me, me);
          cnt.msg++;
        } else if (k === "found") {
          var ft = LV[e[1]].model;
          setEnds(asView(F.createModelAndView({ id: "UMLFoundMessage", parent: I, diagram: d, headView: lp(e[1]), x1: X0 - 70, y1: e.y, x2: cx(e[1]), y2: e.y, modelInitializer: function (m) { m.name = e[2]; m.messageSort = SORT[e[3] || "s"]; m.target = ft; } })), null, ft);
          cnt.msg++;
        } else if (k === "note") {
          var nv = F.createModelAndView({ id: "Note", parent: d, diagram: d, x1: cx(e[1]) + 20, y1: e.y - 12, x2: cx(e[1]) + 280, y2: e.y + 14 });
          app.engine.setProperty(asView(nv) || nv, "text", e[2]);
          cnt.note++;
        }
      } catch (err) {
        bad.push((k === "found" ? "Found Message (" + e[2] + ") : Toolbox의 Found Message로 직접 그리기 - " : (k === "note" ? "노트 (" + e[2] + ") : " : "메시지 " + (e[3] || e[2]) + " : ")) + err);
      }
    });
    var total = function (ks) { return EV.filter(function (e) { return ks.indexOf(e[0]) >= 0; }).length; };
    made.push("시퀀스 1장 (메시지 " + cnt.msg + "/" + total(["m", "self", "found"]) + ", Combined Fragment " + cnt.frag + "/" + frags.length + ", 노트 " + cnt.note + "/" + total(["note"]) + ")");
  })();

  // 3. Class Diagram
  (function () {
    var C = D.cls, K = {}, V = {};
    var d = F.createDiagram({ id: "UMLClassDiagram", parent: M, diagramInitializer: function (x) { x.name = C.name; } });
    var vis = function (v) { return v === "-" ? "private" : "public"; };
    C.classes.forEach(function (c) {
      var kind = c.kind === "enum" ? "UMLEnumeration" : "UMLClass", st = c.kind === "dataType" ? "dataType" : c.st;
      var k = F.createModel({ id: kind, parent: M, modelInitializer: function (m) { m.name = c.name; if (st) m.stereotype = st; if (c.abstract) m.isAbstract = true; } });
      (c.lits || []).forEach(function (l) {
        F.createModel({ id: "UMLEnumerationLiteral", parent: k, field: "literals", modelInitializer: function (m) { m.name = l; } });
      });
      (c.attrs || []).forEach(function (a) {
        F.createModel({ id: "UMLAttribute", parent: k, field: "attributes", modelInitializer: function (m) { m.name = a[1]; m.type = a[2]; m.visibility = vis(a[0]); } });
      });
      (c.ops || []).forEach(function (o) {
        var op = F.createModel({ id: "UMLOperation", parent: k, field: "operations", modelInitializer: function (m) { m.name = o[1]; m.visibility = vis(o[0]); } });
        o[2].forEach(function (t) {
          F.createModel({ id: "UMLParameter", parent: op, field: "parameters", modelInitializer: function (m) { m.name = t; } });
        });
        if (o[3]) F.createModel({ id: "UMLParameter", parent: op, field: "parameters", modelInitializer: function (m) { m.direction = "return"; m.type = o[3]; } });
      });
      K[c.name] = k;
      V[c.name] = F.createViewOf({ model: k, diagram: d, x: c.x, y: c.y });
    });
    var nG = 0, nA = 0;
    (C.gen || []).forEach(function (g) {
      try { F.createModelAndView({ id: "UMLGeneralization", parent: K[g[0]], diagram: d, tailView: V[g[0]], headView: V[g[1]], tailModel: K[g[0]], headModel: K[g[1]] }); nG++; }
      catch (err) { bad.push("상속 " + g[0] + " → " + g[1] + ": " + err); }
    });
    (C.assoc || []).forEach(function (a) {
      try { F.createModelAndView({ id: "UMLAssociation", parent: M, diagram: d, tailView: V[a[0]], headView: V[a[1]], tailModel: K[a[0]], headModel: K[a[1]] }); nA++; }
      catch (err) { bad.push("관계선 " + a[0] + " ── " + a[1] + ": " + err); }
    });
    made.push("클래스 1장 (클래스 " + C.classes.length + "개, 상속 " + nG + "/" + (C.gen || []).length + ", 관계선 " + nA + "/" + (C.assoc || []).length + ")");
  })();

  app.diagrams.repaint();
  console.log(D.model + " 생성: " + made.join(", "));
  if (bad.length) console.log("직접 확인할 것:\n- " + bad.join("\n- "));
})({
  "model": "15 최종 당일안심귀가",
  "uc": {
    "actors": { "학생": "L", "단말기위치정보 «외부»": "R" },
    "ucs": [
      ["10", "만난사람평가", ["학생"]],
      ["15", "당일안심귀가", ["학생", "단말기위치정보 «외부»"]]
    ],
    "rel": [],
    "dias": [{ "name": "15 유스케이스 ③ 모임 종료·사후 관리", "ucs": ["10", "15"] }]
  },
  "seq": {
    "name": "15 시퀀스 당일안심귀가",
    "names": ["«module» 당일안심귀가", "스케줄러", "«외부» 단말기위치정보", "DB", "사후관리UI", "학생"],
    "actors": ["학생"],
    "ev": [
      ["found", 0, "1: 모임종료감지(모임ID: int, 모임종료시각: datetime)", "a"],
      ["m", 0, 3, "2: 출석학생조회(모임ID: int): List<int>", "s"],
      ["m", 3, 0, "", "r"],
      ["loop", "출석 학생마다"],
      ["m", 0, 2, "3: 현재위치조회(학생ID: int): Point", "s"],
      ["m", 2, 0, "", "r"],
      ["m", 0, 3, "4: 자택위치조회(학생ID: int): Point", "s"],
      ["m", 3, 0, "", "r"],
      ["self", 0, "5: 이동시간계산(현재위치: Point, 자택위치: Point): int"],
      ["self", 0, "6: 귀가마감시각계산(모임종료시각: datetime, 추정이동시간: int): datetime"],
      ["m", 0, 4, "7: 귀가모니터링시작알림(학생ID: int, 귀가마감시각: datetime)", "a"],
      ["m", 4, 5, "8: 귀가모니터링시작알림", "a"],
      ["m", 0, 1, "9: 귀가마감시각등록(학생ID: int, 귀가마감시각: datetime)", "s"],
      ["m", 1, 0, "", "r"],
      ["end"],
      ["par", "출석 학생마다 병렬 모니터링"],
      ["loop", ""],
      ["m", 0, 2, "10: 현재위치조회(학생ID: int): Point", "s"],
      ["m", 2, 0, "", "r"],
      ["self", 0, "11: 자택거리계산(현재위치: Point, 자택위치: Point): double"],
      ["break", "자택 반경 100m 이내"],
      ["m", 0, 1, "12: 등록취소(학생ID: int)", "s"],
      ["m", 1, 0, "", "r"],
      ["m", 0, 4, "13: 메시지알림(학생ID: int, 메시지: String)", "a"],
      ["m", 4, 5, "14: 메시지알림", "a"],
      ["note", 0, "해당 학생 처리 종료"],
      ["end"],
      ["break", "귀가 마감 시각 도달"],
      ["m", 1, 0, "15: 귀가마감시각도달(학생ID: int)", "a"],
      ["m", 0, 4, "16: 메시지알림(학생ID: int, 메시지: String)", "a"],
      ["m", 4, 5, "17: 메시지알림", "a"],
      ["note", 0, "해당 학생 처리 종료"],
      ["end"],
      ["end"],
      ["end"]
    ]
  },
  "cls": {
    "name": "15 클래스",
    "classes": [
      { "name": "학생UI", "st": "abstract", "abstract": true, "x": 60, "y": 40 },
      { "name": "사후관리UI", "x": 40, "y": 200, "ops": [["+", "귀가모니터링시작알림", ["int", "datetime"], ""], ["+", "메시지알림", ["int", "String"], ""]] },
      {
        "name": "당일안심귀가",
        "st": "module",
        "x": 380,
        "y": 40,
        "attrs": [
          ["-", "모임ID", "int"],
          ["-", "모임종료시각", "datetime"],
          ["-", "출석학생목록", "List<int>"],
          ["-", "자택위치목록", "List<Point>"],
          ["-", "귀가마감시각목록", "List<datetime>"]
        ],
        "ops": [
          ["+", "모임종료감지", ["int", "datetime"], ""],
          ["-", "이동시간계산", ["Point", "Point"], "int"],
          ["-", "귀가마감시각계산", ["datetime", "int"], "datetime"],
          ["-", "자택거리계산", ["Point", "Point"], "double"],
          ["+", "귀가마감시각도달", ["int"], ""]
        ]
      },
      { "name": "스케줄러", "x": 780, "y": 40, "ops": [["+", "귀가마감시각등록", ["int", "datetime"], ""], ["+", "등록취소", ["int"], ""]] },
      { "name": "단말기위치정보", "st": "외부", "x": 780, "y": 210, "ops": [["+", "현재위치조회", ["int"], "Point"]] },
      { "name": "DB", "x": 780, "y": 360, "ops": [["+", "출석학생조회", ["int"], "List<int>"], ["+", "자택위치조회", ["int"], "Point"]] },
      { "name": "테이블종류", "kind": "enum", "x": 780, "y": 510, "lits": ["출석", "프로필"] },
      { "name": "Point", "kind": "dataType", "x": 420, "y": 380, "attrs": [["-", "위도", "double"], ["-", "경도", "double"]] }
    ],
    "gen": [["사후관리UI", "학생UI"]],
    "assoc": [
      ["당일안심귀가", "사후관리UI"],
      ["당일안심귀가", "스케줄러"],
      ["당일안심귀가", "단말기위치정보"],
      ["당일안심귀가", "DB"],
      ["당일안심귀가", "Point"],
      ["단말기위치정보", "Point"],
      ["DB", "테이블종류"],
      ["DB", "Point"]
    ]
  }
});
