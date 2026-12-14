function doGet(e) {
  return handleRequest({ action: "read" });
}

function doPost(e) {
  var payload = JSON.parse(e.postData.contents);
  return handleRequest(payload);
}

function handleRequest(req) {
  var lock = LockService.getScriptLock();
  lock.tryLock(25000);
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName("People");
    if (!sheet) {
      sheet = ss.insertSheet("People");
      sheet.appendRow(["ID", "NAME", "FACULTY", "LEVEL", "GENDER", "TEAM", "CREATEDAT", "FAMILY"]);
    }
    var meta = ss.getSheetByName("Meta");
    if (!meta) {
      meta = ss.insertSheet("Meta");
      meta.getRange("A1").setValue("{}");
    }

    var rows = sheet.getDataRange().getValues();
    var list = [];
    for (var i = 1; i < rows.length; i++) {
      if (!rows[i][0]) continue;
      list.push({
        id: String(rows[i][0]),
        name: String(rows[i][1]),
        faculty: String(rows[i][2]),
        level: String(rows[i][3]),
        gender: String(rows[i][4]),
        team: String(rows[i][5]),
        createdAt: Number(rows[i][6]) || 0
      });
    }

    if (req.action === "read") {
      return jsonOut({ ok: true, list: list, tally: buildTally(list) });
    }

    if (req.action === "setPerson") {
      var p = req.person;
      var cleanInputName = String(p.name).replace(/\s+/g, " ").trim().toLowerCase();

      // 1. Check if this device UID already registered
      for (var u = 0; u < list.length; u++) {
        if (list[u].id === String(p.id)) {
          return jsonOut({ ok: true, person: list[u], already: true });
        }
      }

      // 2. Check if this Full Name already registered on another browser/device
      for (var j = 0; j < list.length; j++) {
        if (list[j].name.replace(/\s+/g, " ").trim().toLowerCase() === cleanInputName) {
          return jsonOut({ ok: false, code: "duplicate_name", existing: list[j] });
        }
      }

      // 3. Authoritative server-side balancing (4-step priority cascade)
      var c = buildTally(list);
      var assignedTeam = pickTeam(c, p.level, p.gender);
      var familyLabel = assignedTeam === "red" ? "NOEL" : "YESHUA";
      var createdAt = Date.now();

      sheet.appendRow([String(p.id), p.name, p.faculty, p.level, p.gender, assignedTeam, createdAt, familyLabel]);

      var savedPerson = {
        id: String(p.id),
        name: p.name,
        faculty: p.faculty,
        level: p.level,
        gender: p.gender,
        team: assignedTeam,
        createdAt: createdAt
      };
      list.push(savedPerson);
      meta.getRange("A1").setValue(JSON.stringify(buildTally(list)));

      return jsonOut({ ok: true, person: savedPerson, already: false });
    }

    if (req.action === "updateTeam") {
      for (var m = 1; m < rows.length; m++) {
        if (String(rows[m][0]) === String(req.id)) {
          sheet.getRange(m + 1, 6).setValue(req.team);
          sheet.getRange(m + 1, 8).setValue(req.team === "red" ? "NOEL" : "YESHUA");
          for (var x = 0; x < list.length; x++) {
            if (list[x].id === String(req.id)) list[x].team = req.team;
          }
          break;
        }
      }
      meta.getRange("A1").setValue(JSON.stringify(buildTally(list)));
      return jsonOut({ ok: true });
    }

    if (req.action === "deletePerson") {
      for (var d = rows.length - 1; d >= 1; d--) {
        if (String(rows[d][0]) === String(req.id)) {
          sheet.deleteRow(d + 1);
          break;
        }
      }
      var updatedList = list.filter(function(item) { return item.id !== String(req.id); });
      meta.getRange("A1").setValue(JSON.stringify(buildTally(updatedList)));
      return jsonOut({ ok: true });
    }

    if (req.action === "setTally") {
      meta.getRange("A1").setValue(JSON.stringify(req.tally));
      return jsonOut({ ok: true });
    }

    return jsonOut({ ok: false, error: "Unknown action" });
  } finally {
    lock.releaseLock();
  }
}

function buildTally(list) {
  var c = {};
  for (var i = 0; i < list.length; i++) {
    var k = list[i].level + "_" + list[i].gender + "_" + list[i].team;
    c[k] = (c[k] || 0) + 1;
  }
  return c;
}

function cnt(c, team, level, gender) {
  var n = 0;
  for (var k in c) {
    var p = k.split("_");
    if (p[2] === team && (level == null || p[0] === level) && (gender == null || p[1] === gender)) {
      n += c[k];
    }
  }
  return n;
}

function pickTeam(c, level, gender) {
  var steps = [[level, gender], [null, gender], [level, null], [null, null]];
  for (var i = 0; i < steps.length; i++) {
    var r = cnt(c, "red", steps[i][0], steps[i][1]);
    var g = cnt(c, "green", steps[i][0], steps[i][1]);
    if (r < g) return "red";
    if (g < r) return "green";
  }
  return Math.random() < 0.5 ? "red" : "green";
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
