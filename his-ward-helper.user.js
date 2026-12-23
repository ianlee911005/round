// ==UserScript==
// @name         查房小幫手 (HIS 唯讀擷取)
// @namespace    his-ward-helper
// @version      0.9.44
// @updateURL    https://raw.githubusercontent.com/ianlee911005/round/main/his-ward-helper.user.js
// @downloadURL  https://raw.githubusercontent.com/ianlee911005/round/main/his-ward-helper.user.js
// @description  唯讀擷取病人資料（TPR、檢驗、NIS I/O、護理紀錄24h等），本機去識別化後整理成給 Claude 的資料包
// @match        https://web9.vghtpe.gov.tw/emr/qemr/*
// @match        https://rkeprd.vghtpe.gov.tw/*
// @require      https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js
// @require      https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_listValues
// @grant        GM_setClipboard
// @grant        GM_registerMenuCommand
// @grant        GM_xmlhttpRequest
// @grant        GM_openInTab
// @grant        unsafeWindow
// @connect      script.google.com
// @connect      script.googleusercontent.com
// @run-at       document-idle
// ==/UserScript==

(function () {
'use strict';
/* ---- qrcode-generator 1.4.4 (MIT, Kazuhiko Arase) ---- */
//---------------------------------------------------------------------
//
// QR Code Generator for JavaScript
//
// Copyright (c) 2009 Kazuhiko Arase
//
// URL: http://www.d-project.com/
//
// Licensed under the MIT license:
//  http://www.opensource.org/licenses/mit-license.php
//
// The word 'QR Code' is registered trademark of
// DENSO WAVE INCORPORATED
//  http://www.denso-wave.com/qrcode/faqpatent-e.html
//
//---------------------------------------------------------------------

var qrcode = function() {

  //---------------------------------------------------------------------
  // qrcode
  //---------------------------------------------------------------------

  /**
   * qrcode
   * @param typeNumber 1 to 40
   * @param errorCorrectionLevel 'L','M','Q','H'
   */
  var qrcode = function(typeNumber, errorCorrectionLevel) {

    var PAD0 = 0xEC;
    var PAD1 = 0x11;

    var _typeNumber = typeNumber;
    var _errorCorrectionLevel = QRErrorCorrectionLevel[errorCorrectionLevel];
    var _modules = null;
    var _moduleCount = 0;
    var _dataCache = null;
    var _dataList = [];

    var _this = {};

    var makeImpl = function(test, maskPattern) {

      _moduleCount = _typeNumber * 4 + 17;
      _modules = function(moduleCount) {
        var modules = new Array(moduleCount);
        for (var row = 0; row < moduleCount; row += 1) {
          modules[row] = new Array(moduleCount);
          for (var col = 0; col < moduleCount; col += 1) {
            modules[row][col] = null;
          }
        }
        return modules;
      }(_moduleCount);

      setupPositionProbePattern(0, 0);
      setupPositionProbePattern(_moduleCount - 7, 0);
      setupPositionProbePattern(0, _moduleCount - 7);
      setupPositionAdjustPattern();
      setupTimingPattern();
      setupTypeInfo(test, maskPattern);

      if (_typeNumber >= 7) {
        setupTypeNumber(test);
      }

      if (_dataCache == null) {
        _dataCache = createData(_typeNumber, _errorCorrectionLevel, _dataList);
      }

      mapData(_dataCache, maskPattern);
    };

    var setupPositionProbePattern = function(row, col) {

      for (var r = -1; r <= 7; r += 1) {

        if (row + r <= -1 || _moduleCount <= row + r) continue;

        for (var c = -1; c <= 7; c += 1) {

          if (col + c <= -1 || _moduleCount <= col + c) continue;

          if ( (0 <= r && r <= 6 && (c == 0 || c == 6) )
              || (0 <= c && c <= 6 && (r == 0 || r == 6) )
              || (2 <= r && r <= 4 && 2 <= c && c <= 4) ) {
            _modules[row + r][col + c] = true;
          } else {
            _modules[row + r][col + c] = false;
          }
        }
      }
    };

    var getBestMaskPattern = function() {

      var minLostPoint = 0;
      var pattern = 0;

      for (var i = 0; i < 8; i += 1) {

        makeImpl(true, i);

        var lostPoint = QRUtil.getLostPoint(_this);

        if (i == 0 || minLostPoint > lostPoint) {
          minLostPoint = lostPoint;
          pattern = i;
        }
      }

      return pattern;
    };

    var setupTimingPattern = function() {

      for (var r = 8; r < _moduleCount - 8; r += 1) {
        if (_modules[r][6] != null) {
          continue;
        }
        _modules[r][6] = (r % 2 == 0);
      }

      for (var c = 8; c < _moduleCount - 8; c += 1) {
        if (_modules[6][c] != null) {
          continue;
        }
        _modules[6][c] = (c % 2 == 0);
      }
    };

    var setupPositionAdjustPattern = function() {

      var pos = QRUtil.getPatternPosition(_typeNumber);

      for (var i = 0; i < pos.length; i += 1) {

        for (var j = 0; j < pos.length; j += 1) {

          var row = pos[i];
          var col = pos[j];

          if (_modules[row][col] != null) {
            continue;
          }

          for (var r = -2; r <= 2; r += 1) {

            for (var c = -2; c <= 2; c += 1) {

              if (r == -2 || r == 2 || c == -2 || c == 2
                  || (r == 0 && c == 0) ) {
                _modules[row + r][col + c] = true;
              } else {
                _modules[row + r][col + c] = false;
              }
            }
          }
        }
      }
    };

    var setupTypeNumber = function(test) {

      var bits = QRUtil.getBCHTypeNumber(_typeNumber);

      for (var i = 0; i < 18; i += 1) {
        var mod = (!test && ( (bits >> i) & 1) == 1);
        _modules[Math.floor(i / 3)][i % 3 + _moduleCount - 8 - 3] = mod;
      }

      for (var i = 0; i < 18; i += 1) {
        var mod = (!test && ( (bits >> i) & 1) == 1);
        _modules[i % 3 + _moduleCount - 8 - 3][Math.floor(i / 3)] = mod;
      }
    };

    var setupTypeInfo = function(test, maskPattern) {

      var data = (_errorCorrectionLevel << 3) | maskPattern;
      var bits = QRUtil.getBCHTypeInfo(data);

      // vertical
      for (var i = 0; i < 15; i += 1) {

        var mod = (!test && ( (bits >> i) & 1) == 1);

        if (i < 6) {
          _modules[i][8] = mod;
        } else if (i < 8) {
          _modules[i + 1][8] = mod;
        } else {
          _modules[_moduleCount - 15 + i][8] = mod;
        }
      }

      // horizontal
      for (var i = 0; i < 15; i += 1) {

        var mod = (!test && ( (bits >> i) & 1) == 1);

        if (i < 8) {
          _modules[8][_moduleCount - i - 1] = mod;
        } else if (i < 9) {
          _modules[8][15 - i - 1 + 1] = mod;
        } else {
          _modules[8][15 - i - 1] = mod;
        }
      }

      // fixed module
      _modules[_moduleCount - 8][8] = (!test);
    };

    var mapData = function(data, maskPattern) {

      var inc = -1;
      var row = _moduleCount - 1;
      var bitIndex = 7;
      var byteIndex = 0;
      var maskFunc = QRUtil.getMaskFunction(maskPattern);

      for (var col = _moduleCount - 1; col > 0; col -= 2) {

        if (col == 6) col -= 1;

        while (true) {

          for (var c = 0; c < 2; c += 1) {

            if (_modules[row][col - c] == null) {

              var dark = false;

              if (byteIndex < data.length) {
                dark = ( ( (data[byteIndex] >>> bitIndex) & 1) == 1);
              }

              var mask = maskFunc(row, col - c);

              if (mask) {
                dark = !dark;
              }

              _modules[row][col - c] = dark;
              bitIndex -= 1;

              if (bitIndex == -1) {
                byteIndex += 1;
                bitIndex = 7;
              }
            }
          }

          row += inc;

          if (row < 0 || _moduleCount <= row) {
            row -= inc;
            inc = -inc;
            break;
          }
        }
      }
    };

    var createBytes = function(buffer, rsBlocks) {

      var offset = 0;

      var maxDcCount = 0;
      var maxEcCount = 0;

      var dcdata = new Array(rsBlocks.length);
      var ecdata = new Array(rsBlocks.length);

      for (var r = 0; r < rsBlocks.length; r += 1) {

        var dcCount = rsBlocks[r].dataCount;
        var ecCount = rsBlocks[r].totalCount - dcCount;

        maxDcCount = Math.max(maxDcCount, dcCount);
        maxEcCount = Math.max(maxEcCount, ecCount);

        dcdata[r] = new Array(dcCount);

        for (var i = 0; i < dcdata[r].length; i += 1) {
          dcdata[r][i] = 0xff & buffer.getBuffer()[i + offset];
        }
        offset += dcCount;

        var rsPoly = QRUtil.getErrorCorrectPolynomial(ecCount);
        var rawPoly = qrPolynomial(dcdata[r], rsPoly.getLength() - 1);

        var modPoly = rawPoly.mod(rsPoly);
        ecdata[r] = new Array(rsPoly.getLength() - 1);
        for (var i = 0; i < ecdata[r].length; i += 1) {
          var modIndex = i + modPoly.getLength() - ecdata[r].length;
          ecdata[r][i] = (modIndex >= 0)? modPoly.getAt(modIndex) : 0;
        }
      }

      var totalCodeCount = 0;
      for (var i = 0; i < rsBlocks.length; i += 1) {
        totalCodeCount += rsBlocks[i].totalCount;
      }

      var data = new Array(totalCodeCount);
      var index = 0;

      for (var i = 0; i < maxDcCount; i += 1) {
        for (var r = 0; r < rsBlocks.length; r += 1) {
          if (i < dcdata[r].length) {
            data[index] = dcdata[r][i];
            index += 1;
          }
        }
      }

      for (var i = 0; i < maxEcCount; i += 1) {
        for (var r = 0; r < rsBlocks.length; r += 1) {
          if (i < ecdata[r].length) {
            data[index] = ecdata[r][i];
            index += 1;
          }
        }
      }

      return data;
    };

    var createData = function(typeNumber, errorCorrectionLevel, dataList) {

      var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, errorCorrectionLevel);

      var buffer = qrBitBuffer();

      for (var i = 0; i < dataList.length; i += 1) {
        var data = dataList[i];
        buffer.put(data.getMode(), 4);
        buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber) );
        data.write(buffer);
      }

      // calc num max data.
      var totalDataCount = 0;
      for (var i = 0; i < rsBlocks.length; i += 1) {
        totalDataCount += rsBlocks[i].dataCount;
      }

      if (buffer.getLengthInBits() > totalDataCount * 8) {
        throw 'code length overflow. ('
          + buffer.getLengthInBits()
          + '>'
          + totalDataCount * 8
          + ')';
      }

      // end code
      if (buffer.getLengthInBits() + 4 <= totalDataCount * 8) {
        buffer.put(0, 4);
      }

      // padding
      while (buffer.getLengthInBits() % 8 != 0) {
        buffer.putBit(false);
      }

      // padding
      while (true) {

        if (buffer.getLengthInBits() >= totalDataCount * 8) {
          break;
        }
        buffer.put(PAD0, 8);

        if (buffer.getLengthInBits() >= totalDataCount * 8) {
          break;
        }
        buffer.put(PAD1, 8);
      }

      return createBytes(buffer, rsBlocks);
    };

    _this.addData = function(data, mode) {

      mode = mode || 'Byte';

      var newData = null;

      switch(mode) {
      case 'Numeric' :
        newData = qrNumber(data);
        break;
      case 'Alphanumeric' :
        newData = qrAlphaNum(data);
        break;
      case 'Byte' :
        newData = qr8BitByte(data);
        break;
      case 'Kanji' :
        newData = qrKanji(data);
        break;
      default :
        throw 'mode:' + mode;
      }

      _dataList.push(newData);
      _dataCache = null;
    };

    _this.isDark = function(row, col) {
      if (row < 0 || _moduleCount <= row || col < 0 || _moduleCount <= col) {
        throw row + ',' + col;
      }
      return _modules[row][col];
    };

    _this.getModuleCount = function() {
      return _moduleCount;
    };

    _this.make = function() {
      if (_typeNumber < 1) {
        var typeNumber = 1;

        for (; typeNumber < 40; typeNumber++) {
          var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, _errorCorrectionLevel);
          var buffer = qrBitBuffer();

          for (var i = 0; i < _dataList.length; i++) {
            var data = _dataList[i];
            buffer.put(data.getMode(), 4);
            buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber) );
            data.write(buffer);
          }

          var totalDataCount = 0;
          for (var i = 0; i < rsBlocks.length; i++) {
            totalDataCount += rsBlocks[i].dataCount;
          }

          if (buffer.getLengthInBits() <= totalDataCount * 8) {
            break;
          }
        }

        _typeNumber = typeNumber;
      }

      makeImpl(false, getBestMaskPattern() );
    };

    _this.createTableTag = function(cellSize, margin) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var qrHtml = '';

      qrHtml += '<table style="';
      qrHtml += ' border-width: 0px; border-style: none;';
      qrHtml += ' border-collapse: collapse;';
      qrHtml += ' padding: 0px; margin: ' + margin + 'px;';
      qrHtml += '">';
      qrHtml += '<tbody>';

      for (var r = 0; r < _this.getModuleCount(); r += 1) {

        qrHtml += '<tr>';

        for (var c = 0; c < _this.getModuleCount(); c += 1) {
          qrHtml += '<td style="';
          qrHtml += ' border-width: 0px; border-style: none;';
          qrHtml += ' border-collapse: collapse;';
          qrHtml += ' padding: 0px; margin: 0px;';
          qrHtml += ' width: ' + cellSize + 'px;';
          qrHtml += ' height: ' + cellSize + 'px;';
          qrHtml += ' background-color: ';
          qrHtml += _this.isDark(r, c)? '#000000' : '#ffffff';
          qrHtml += ';';
          qrHtml += '"/>';
        }

        qrHtml += '</tr>';
      }

      qrHtml += '</tbody>';
      qrHtml += '</table>';

      return qrHtml;
    };

    _this.createSvgTag = function(cellSize, margin, alt, title) {

      var opts = {};
      if (typeof arguments[0] == 'object') {
        // Called by options.
        opts = arguments[0];
        // overwrite cellSize and margin.
        cellSize = opts.cellSize;
        margin = opts.margin;
        alt = opts.alt;
        title = opts.title;
      }

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      // Compose alt property surrogate
      alt = (typeof alt === 'string') ? {text: alt} : alt || {};
      alt.text = alt.text || null;
      alt.id = (alt.text) ? alt.id || 'qrcode-description' : null;

      // Compose title property surrogate
      title = (typeof title === 'string') ? {text: title} : title || {};
      title.text = title.text || null;
      title.id = (title.text) ? title.id || 'qrcode-title' : null;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var c, mc, r, mr, qrSvg='', rect;

      rect = 'l' + cellSize + ',0 0,' + cellSize +
        ' -' + cellSize + ',0 0,-' + cellSize + 'z ';

      qrSvg += '<svg version="1.1" xmlns="http://www.w3.org/2000/svg"';
      qrSvg += !opts.scalable ? ' width="' + size + 'px" height="' + size + 'px"' : '';
      qrSvg += ' viewBox="0 0 ' + size + ' ' + size + '" ';
      qrSvg += ' preserveAspectRatio="xMinYMin meet"';
      qrSvg += (title.text || alt.text) ? ' role="img" aria-labelledby="' +
          escapeXml([title.id, alt.id].join(' ').trim() ) + '"' : '';
      qrSvg += '>';
      qrSvg += (title.text) ? '<title id="' + escapeXml(title.id) + '">' +
          escapeXml(title.text) + '</title>' : '';
      qrSvg += (alt.text) ? '<description id="' + escapeXml(alt.id) + '">' +
          escapeXml(alt.text) + '</description>' : '';
      qrSvg += '<rect width="100%" height="100%" fill="white" cx="0" cy="0"/>';
      qrSvg += '<path d="';

      for (r = 0; r < _this.getModuleCount(); r += 1) {
        mr = r * cellSize + margin;
        for (c = 0; c < _this.getModuleCount(); c += 1) {
          if (_this.isDark(r, c) ) {
            mc = c*cellSize+margin;
            qrSvg += 'M' + mc + ',' + mr + rect;
          }
        }
      }

      qrSvg += '" stroke="transparent" fill="black"/>';
      qrSvg += '</svg>';

      return qrSvg;
    };

    _this.createDataURL = function(cellSize, margin) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      return createDataURL(size, size, function(x, y) {
        if (min <= x && x < max && min <= y && y < max) {
          var c = Math.floor( (x - min) / cellSize);
          var r = Math.floor( (y - min) / cellSize);
          return _this.isDark(r, c)? 0 : 1;
        } else {
          return 1;
        }
      } );
    };

    _this.createImgTag = function(cellSize, margin, alt) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;

      var img = '';
      img += '<img';
      img += '\u0020src="';
      img += _this.createDataURL(cellSize, margin);
      img += '"';
      img += '\u0020width="';
      img += size;
      img += '"';
      img += '\u0020height="';
      img += size;
      img += '"';
      if (alt) {
        img += '\u0020alt="';
        img += escapeXml(alt);
        img += '"';
      }
      img += '/>';

      return img;
    };

    var escapeXml = function(s) {
      var escaped = '';
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charAt(i);
        switch(c) {
        case '<': escaped += '&lt;'; break;
        case '>': escaped += '&gt;'; break;
        case '&': escaped += '&amp;'; break;
        case '"': escaped += '&quot;'; break;
        default : escaped += c; break;
        }
      }
      return escaped;
    };

    var _createHalfASCII = function(margin) {
      var cellSize = 1;
      margin = (typeof margin == 'undefined')? cellSize * 2 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      var y, x, r1, r2, p;

      var blocks = {
        '██': '█',
        '█ ': '▀',
        ' █': '▄',
        '  ': ' '
      };

      var blocksLastLineNoMargin = {
        '██': '▀',
        '█ ': '▀',
        ' █': ' ',
        '  ': ' '
      };

      var ascii = '';
      for (y = 0; y < size; y += 2) {
        r1 = Math.floor((y - min) / cellSize);
        r2 = Math.floor((y + 1 - min) / cellSize);
        for (x = 0; x < size; x += 1) {
          p = '█';

          if (min <= x && x < max && min <= y && y < max && _this.isDark(r1, Math.floor((x - min) / cellSize))) {
            p = ' ';
          }

          if (min <= x && x < max && min <= y+1 && y+1 < max && _this.isDark(r2, Math.floor((x - min) / cellSize))) {
            p += ' ';
          }
          else {
            p += '█';
          }

          // Output 2 characters per pixel, to create full square. 1 character per pixels gives only half width of square.
          ascii += (margin < 1 && y+1 >= max) ? blocksLastLineNoMargin[p] : blocks[p];
        }

        ascii += '\n';
      }

      if (size % 2 && margin > 0) {
        return ascii.substring(0, ascii.length - size - 1) + Array(size+1).join('▀');
      }

      return ascii.substring(0, ascii.length-1);
    };

    _this.createASCII = function(cellSize, margin) {
      cellSize = cellSize || 1;

      if (cellSize < 2) {
        return _createHalfASCII(margin);
      }

      cellSize -= 1;
      margin = (typeof margin == 'undefined')? cellSize * 2 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      var y, x, r, p;

      var white = Array(cellSize+1).join('██');
      var black = Array(cellSize+1).join('  ');

      var ascii = '';
      var line = '';
      for (y = 0; y < size; y += 1) {
        r = Math.floor( (y - min) / cellSize);
        line = '';
        for (x = 0; x < size; x += 1) {
          p = 1;

          if (min <= x && x < max && min <= y && y < max && _this.isDark(r, Math.floor((x - min) / cellSize))) {
            p = 0;
          }

          // Output 2 characters per pixel, to create full square. 1 character per pixels gives only half width of square.
          line += p ? white : black;
        }

        for (r = 0; r < cellSize; r += 1) {
          ascii += line + '\n';
        }
      }

      return ascii.substring(0, ascii.length-1);
    };

    _this.renderTo2dContext = function(context, cellSize) {
      cellSize = cellSize || 2;
      var length = _this.getModuleCount();
      for (var row = 0; row < length; row++) {
        for (var col = 0; col < length; col++) {
          context.fillStyle = _this.isDark(row, col) ? 'black' : 'white';
          context.fillRect(row * cellSize, col * cellSize, cellSize, cellSize);
        }
      }
    }

    return _this;
  };

  //---------------------------------------------------------------------
  // qrcode.stringToBytes
  //---------------------------------------------------------------------

  qrcode.stringToBytesFuncs = {
    'default' : function(s) {
      var bytes = [];
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charCodeAt(i);
        bytes.push(c & 0xff);
      }
      return bytes;
    }
  };

  qrcode.stringToBytes = qrcode.stringToBytesFuncs['default'];

  //---------------------------------------------------------------------
  // qrcode.createStringToBytes
  //---------------------------------------------------------------------

  /**
   * @param unicodeData base64 string of byte array.
   * [16bit Unicode],[16bit Bytes], ...
   * @param numChars
   */
  qrcode.createStringToBytes = function(unicodeData, numChars) {

    // create conversion map.

    var unicodeMap = function() {

      var bin = base64DecodeInputStream(unicodeData);
      var read = function() {
        var b = bin.read();
        if (b == -1) throw 'eof';
        return b;
      };

      var count = 0;
      var unicodeMap = {};
      while (true) {
        var b0 = bin.read();
        if (b0 == -1) break;
        var b1 = read();
        var b2 = read();
        var b3 = read();
        var k = String.fromCharCode( (b0 << 8) | b1);
        var v = (b2 << 8) | b3;
        unicodeMap[k] = v;
        count += 1;
      }
      if (count != numChars) {
        throw count + ' != ' + numChars;
      }

      return unicodeMap;
    }();

    var unknownChar = '?'.charCodeAt(0);

    return function(s) {
      var bytes = [];
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charCodeAt(i);
        if (c < 128) {
          bytes.push(c);
        } else {
          var b = unicodeMap[s.charAt(i)];
          if (typeof b == 'number') {
            if ( (b & 0xff) == b) {
              // 1byte
              bytes.push(b);
            } else {
              // 2bytes
              bytes.push(b >>> 8);
              bytes.push(b & 0xff);
            }
          } else {
            bytes.push(unknownChar);
          }
        }
      }
      return bytes;
    };
  };

  //---------------------------------------------------------------------
  // QRMode
  //---------------------------------------------------------------------

  var QRMode = {
    MODE_NUMBER :    1 << 0,
    MODE_ALPHA_NUM : 1 << 1,
    MODE_8BIT_BYTE : 1 << 2,
    MODE_KANJI :     1 << 3
  };

  //---------------------------------------------------------------------
  // QRErrorCorrectionLevel
  //---------------------------------------------------------------------

  var QRErrorCorrectionLevel = {
    L : 1,
    M : 0,
    Q : 3,
    H : 2
  };

  //---------------------------------------------------------------------
  // QRMaskPattern
  //---------------------------------------------------------------------

  var QRMaskPattern = {
    PATTERN000 : 0,
    PATTERN001 : 1,
    PATTERN010 : 2,
    PATTERN011 : 3,
    PATTERN100 : 4,
    PATTERN101 : 5,
    PATTERN110 : 6,
    PATTERN111 : 7
  };

  //---------------------------------------------------------------------
  // QRUtil
  //---------------------------------------------------------------------

  var QRUtil = function() {

    var PATTERN_POSITION_TABLE = [
      [],
      [6, 18],
      [6, 22],
      [6, 26],
      [6, 30],
      [6, 34],
      [6, 22, 38],
      [6, 24, 42],
      [6, 26, 46],
      [6, 28, 50],
      [6, 30, 54],
      [6, 32, 58],
      [6, 34, 62],
      [6, 26, 46, 66],
      [6, 26, 48, 70],
      [6, 26, 50, 74],
      [6, 30, 54, 78],
      [6, 30, 56, 82],
      [6, 30, 58, 86],
      [6, 34, 62, 90],
      [6, 28, 50, 72, 94],
      [6, 26, 50, 74, 98],
      [6, 30, 54, 78, 102],
      [6, 28, 54, 80, 106],
      [6, 32, 58, 84, 110],
      [6, 30, 58, 86, 114],
      [6, 34, 62, 90, 118],
      [6, 26, 50, 74, 98, 122],
      [6, 30, 54, 78, 102, 126],
      [6, 26, 52, 78, 104, 130],
      [6, 30, 56, 82, 108, 134],
      [6, 34, 60, 86, 112, 138],
      [6, 30, 58, 86, 114, 142],
      [6, 34, 62, 90, 118, 146],
      [6, 30, 54, 78, 102, 126, 150],
      [6, 24, 50, 76, 102, 128, 154],
      [6, 28, 54, 80, 106, 132, 158],
      [6, 32, 58, 84, 110, 136, 162],
      [6, 26, 54, 82, 110, 138, 166],
      [6, 30, 58, 86, 114, 142, 170]
    ];
    var G15 = (1 << 10) | (1 << 8) | (1 << 5) | (1 << 4) | (1 << 2) | (1 << 1) | (1 << 0);
    var G18 = (1 << 12) | (1 << 11) | (1 << 10) | (1 << 9) | (1 << 8) | (1 << 5) | (1 << 2) | (1 << 0);
    var G15_MASK = (1 << 14) | (1 << 12) | (1 << 10) | (1 << 4) | (1 << 1);

    var _this = {};

    var getBCHDigit = function(data) {
      var digit = 0;
      while (data != 0) {
        digit += 1;
        data >>>= 1;
      }
      return digit;
    };

    _this.getBCHTypeInfo = function(data) {
      var d = data << 10;
      while (getBCHDigit(d) - getBCHDigit(G15) >= 0) {
        d ^= (G15 << (getBCHDigit(d) - getBCHDigit(G15) ) );
      }
      return ( (data << 10) | d) ^ G15_MASK;
    };

    _this.getBCHTypeNumber = function(data) {
      var d = data << 12;
      while (getBCHDigit(d) - getBCHDigit(G18) >= 0) {
        d ^= (G18 << (getBCHDigit(d) - getBCHDigit(G18) ) );
      }
      return (data << 12) | d;
    };

    _this.getPatternPosition = function(typeNumber) {
      return PATTERN_POSITION_TABLE[typeNumber - 1];
    };

    _this.getMaskFunction = function(maskPattern) {

      switch (maskPattern) {

      case QRMaskPattern.PATTERN000 :
        return function(i, j) { return (i + j) % 2 == 0; };
      case QRMaskPattern.PATTERN001 :
        return function(i, j) { return i % 2 == 0; };
      case QRMaskPattern.PATTERN010 :
        return function(i, j) { return j % 3 == 0; };
      case QRMaskPattern.PATTERN011 :
        return function(i, j) { return (i + j) % 3 == 0; };
      case QRMaskPattern.PATTERN100 :
        return function(i, j) { return (Math.floor(i / 2) + Math.floor(j / 3) ) % 2 == 0; };
      case QRMaskPattern.PATTERN101 :
        return function(i, j) { return (i * j) % 2 + (i * j) % 3 == 0; };
      case QRMaskPattern.PATTERN110 :
        return function(i, j) { return ( (i * j) % 2 + (i * j) % 3) % 2 == 0; };
      case QRMaskPattern.PATTERN111 :
        return function(i, j) { return ( (i * j) % 3 + (i + j) % 2) % 2 == 0; };

      default :
        throw 'bad maskPattern:' + maskPattern;
      }
    };

    _this.getErrorCorrectPolynomial = function(errorCorrectLength) {
      var a = qrPolynomial([1], 0);
      for (var i = 0; i < errorCorrectLength; i += 1) {
        a = a.multiply(qrPolynomial([1, QRMath.gexp(i)], 0) );
      }
      return a;
    };

    _this.getLengthInBits = function(mode, type) {

      if (1 <= type && type < 10) {

        // 1 - 9

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 10;
        case QRMode.MODE_ALPHA_NUM : return 9;
        case QRMode.MODE_8BIT_BYTE : return 8;
        case QRMode.MODE_KANJI     : return 8;
        default :
          throw 'mode:' + mode;
        }

      } else if (type < 27) {

        // 10 - 26

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 12;
        case QRMode.MODE_ALPHA_NUM : return 11;
        case QRMode.MODE_8BIT_BYTE : return 16;
        case QRMode.MODE_KANJI     : return 10;
        default :
          throw 'mode:' + mode;
        }

      } else if (type < 41) {

        // 27 - 40

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 14;
        case QRMode.MODE_ALPHA_NUM : return 13;
        case QRMode.MODE_8BIT_BYTE : return 16;
        case QRMode.MODE_KANJI     : return 12;
        default :
          throw 'mode:' + mode;
        }

      } else {
        throw 'type:' + type;
      }
    };

    _this.getLostPoint = function(qrcode) {

      var moduleCount = qrcode.getModuleCount();

      var lostPoint = 0;

      // LEVEL1

      for (var row = 0; row < moduleCount; row += 1) {
        for (var col = 0; col < moduleCount; col += 1) {

          var sameCount = 0;
          var dark = qrcode.isDark(row, col);

          for (var r = -1; r <= 1; r += 1) {

            if (row + r < 0 || moduleCount <= row + r) {
              continue;
            }

            for (var c = -1; c <= 1; c += 1) {

              if (col + c < 0 || moduleCount <= col + c) {
                continue;
              }

              if (r == 0 && c == 0) {
                continue;
              }

              if (dark == qrcode.isDark(row + r, col + c) ) {
                sameCount += 1;
              }
            }
          }

          if (sameCount > 5) {
            lostPoint += (3 + sameCount - 5);
          }
        }
      };

      // LEVEL2

      for (var row = 0; row < moduleCount - 1; row += 1) {
        for (var col = 0; col < moduleCount - 1; col += 1) {
          var count = 0;
          if (qrcode.isDark(row, col) ) count += 1;
          if (qrcode.isDark(row + 1, col) ) count += 1;
          if (qrcode.isDark(row, col + 1) ) count += 1;
          if (qrcode.isDark(row + 1, col + 1) ) count += 1;
          if (count == 0 || count == 4) {
            lostPoint += 3;
          }
        }
      }

      // LEVEL3

      for (var row = 0; row < moduleCount; row += 1) {
        for (var col = 0; col < moduleCount - 6; col += 1) {
          if (qrcode.isDark(row, col)
              && !qrcode.isDark(row, col + 1)
              &&  qrcode.isDark(row, col + 2)
              &&  qrcode.isDark(row, col + 3)
              &&  qrcode.isDark(row, col + 4)
              && !qrcode.isDark(row, col + 5)
              &&  qrcode.isDark(row, col + 6) ) {
            lostPoint += 40;
          }
        }
      }

      for (var col = 0; col < moduleCount; col += 1) {
        for (var row = 0; row < moduleCount - 6; row += 1) {
          if (qrcode.isDark(row, col)
              && !qrcode.isDark(row + 1, col)
              &&  qrcode.isDark(row + 2, col)
              &&  qrcode.isDark(row + 3, col)
              &&  qrcode.isDark(row + 4, col)
              && !qrcode.isDark(row + 5, col)
              &&  qrcode.isDark(row + 6, col) ) {
            lostPoint += 40;
          }
        }
      }

      // LEVEL4

      var darkCount = 0;

      for (var col = 0; col < moduleCount; col += 1) {
        for (var row = 0; row < moduleCount; row += 1) {
          if (qrcode.isDark(row, col) ) {
            darkCount += 1;
          }
        }
      }

      var ratio = Math.abs(100 * darkCount / moduleCount / moduleCount - 50) / 5;
      lostPoint += ratio * 10;

      return lostPoint;
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // QRMath
  //---------------------------------------------------------------------

  var QRMath = function() {

    var EXP_TABLE = new Array(256);
    var LOG_TABLE = new Array(256);

    // initialize tables
    for (var i = 0; i < 8; i += 1) {
      EXP_TABLE[i] = 1 << i;
    }
    for (var i = 8; i < 256; i += 1) {
      EXP_TABLE[i] = EXP_TABLE[i - 4]
        ^ EXP_TABLE[i - 5]
        ^ EXP_TABLE[i - 6]
        ^ EXP_TABLE[i - 8];
    }
    for (var i = 0; i < 255; i += 1) {
      LOG_TABLE[EXP_TABLE[i] ] = i;
    }

    var _this = {};

    _this.glog = function(n) {

      if (n < 1) {
        throw 'glog(' + n + ')';
      }

      return LOG_TABLE[n];
    };

    _this.gexp = function(n) {

      while (n < 0) {
        n += 255;
      }

      while (n >= 256) {
        n -= 255;
      }

      return EXP_TABLE[n];
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // qrPolynomial
  //---------------------------------------------------------------------

  function qrPolynomial(num, shift) {

    if (typeof num.length == 'undefined') {
      throw num.length + '/' + shift;
    }

    var _num = function() {
      var offset = 0;
      while (offset < num.length && num[offset] == 0) {
        offset += 1;
      }
      var _num = new Array(num.length - offset + shift);
      for (var i = 0; i < num.length - offset; i += 1) {
        _num[i] = num[i + offset];
      }
      return _num;
    }();

    var _this = {};

    _this.getAt = function(index) {
      return _num[index];
    };

    _this.getLength = function() {
      return _num.length;
    };

    _this.multiply = function(e) {

      var num = new Array(_this.getLength() + e.getLength() - 1);

      for (var i = 0; i < _this.getLength(); i += 1) {
        for (var j = 0; j < e.getLength(); j += 1) {
          num[i + j] ^= QRMath.gexp(QRMath.glog(_this.getAt(i) ) + QRMath.glog(e.getAt(j) ) );
        }
      }

      return qrPolynomial(num, 0);
    };

    _this.mod = function(e) {

      if (_this.getLength() - e.getLength() < 0) {
        return _this;
      }

      var ratio = QRMath.glog(_this.getAt(0) ) - QRMath.glog(e.getAt(0) );

      var num = new Array(_this.getLength() );
      for (var i = 0; i < _this.getLength(); i += 1) {
        num[i] = _this.getAt(i);
      }

      for (var i = 0; i < e.getLength(); i += 1) {
        num[i] ^= QRMath.gexp(QRMath.glog(e.getAt(i) ) + ratio);
      }

      // recursive call
      return qrPolynomial(num, 0).mod(e);
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // QRRSBlock
  //---------------------------------------------------------------------

  var QRRSBlock = function() {

    var RS_BLOCK_TABLE = [

      // L
      // M
      // Q
      // H

      // 1
      [1, 26, 19],
      [1, 26, 16],
      [1, 26, 13],
      [1, 26, 9],

      // 2
      [1, 44, 34],
      [1, 44, 28],
      [1, 44, 22],
      [1, 44, 16],

      // 3
      [1, 70, 55],
      [1, 70, 44],
      [2, 35, 17],
      [2, 35, 13],

      // 4
      [1, 100, 80],
      [2, 50, 32],
      [2, 50, 24],
      [4, 25, 9],

      // 5
      [1, 134, 108],
      [2, 67, 43],
      [2, 33, 15, 2, 34, 16],
      [2, 33, 11, 2, 34, 12],

      // 6
      [2, 86, 68],
      [4, 43, 27],
      [4, 43, 19],
      [4, 43, 15],

      // 7
      [2, 98, 78],
      [4, 49, 31],
      [2, 32, 14, 4, 33, 15],
      [4, 39, 13, 1, 40, 14],

      // 8
      [2, 121, 97],
      [2, 60, 38, 2, 61, 39],
      [4, 40, 18, 2, 41, 19],
      [4, 40, 14, 2, 41, 15],

      // 9
      [2, 146, 116],
      [3, 58, 36, 2, 59, 37],
      [4, 36, 16, 4, 37, 17],
      [4, 36, 12, 4, 37, 13],

      // 10
      [2, 86, 68, 2, 87, 69],
      [4, 69, 43, 1, 70, 44],
      [6, 43, 19, 2, 44, 20],
      [6, 43, 15, 2, 44, 16],

      // 11
      [4, 101, 81],
      [1, 80, 50, 4, 81, 51],
      [4, 50, 22, 4, 51, 23],
      [3, 36, 12, 8, 37, 13],

      // 12
      [2, 116, 92, 2, 117, 93],
      [6, 58, 36, 2, 59, 37],
      [4, 46, 20, 6, 47, 21],
      [7, 42, 14, 4, 43, 15],

      // 13
      [4, 133, 107],
      [8, 59, 37, 1, 60, 38],
      [8, 44, 20, 4, 45, 21],
      [12, 33, 11, 4, 34, 12],

      // 14
      [3, 145, 115, 1, 146, 116],
      [4, 64, 40, 5, 65, 41],
      [11, 36, 16, 5, 37, 17],
      [11, 36, 12, 5, 37, 13],

      // 15
      [5, 109, 87, 1, 110, 88],
      [5, 65, 41, 5, 66, 42],
      [5, 54, 24, 7, 55, 25],
      [11, 36, 12, 7, 37, 13],

      // 16
      [5, 122, 98, 1, 123, 99],
      [7, 73, 45, 3, 74, 46],
      [15, 43, 19, 2, 44, 20],
      [3, 45, 15, 13, 46, 16],

      // 17
      [1, 135, 107, 5, 136, 108],
      [10, 74, 46, 1, 75, 47],
      [1, 50, 22, 15, 51, 23],
      [2, 42, 14, 17, 43, 15],

      // 18
      [5, 150, 120, 1, 151, 121],
      [9, 69, 43, 4, 70, 44],
      [17, 50, 22, 1, 51, 23],
      [2, 42, 14, 19, 43, 15],

      // 19
      [3, 141, 113, 4, 142, 114],
      [3, 70, 44, 11, 71, 45],
      [17, 47, 21, 4, 48, 22],
      [9, 39, 13, 16, 40, 14],

      // 20
      [3, 135, 107, 5, 136, 108],
      [3, 67, 41, 13, 68, 42],
      [15, 54, 24, 5, 55, 25],
      [15, 43, 15, 10, 44, 16],

      // 21
      [4, 144, 116, 4, 145, 117],
      [17, 68, 42],
      [17, 50, 22, 6, 51, 23],
      [19, 46, 16, 6, 47, 17],

      // 22
      [2, 139, 111, 7, 140, 112],
      [17, 74, 46],
      [7, 54, 24, 16, 55, 25],
      [34, 37, 13],

      // 23
      [4, 151, 121, 5, 152, 122],
      [4, 75, 47, 14, 76, 48],
      [11, 54, 24, 14, 55, 25],
      [16, 45, 15, 14, 46, 16],

      // 24
      [6, 147, 117, 4, 148, 118],
      [6, 73, 45, 14, 74, 46],
      [11, 54, 24, 16, 55, 25],
      [30, 46, 16, 2, 47, 17],

      // 25
      [8, 132, 106, 4, 133, 107],
      [8, 75, 47, 13, 76, 48],
      [7, 54, 24, 22, 55, 25],
      [22, 45, 15, 13, 46, 16],

      // 26
      [10, 142, 114, 2, 143, 115],
      [19, 74, 46, 4, 75, 47],
      [28, 50, 22, 6, 51, 23],
      [33, 46, 16, 4, 47, 17],

      // 27
      [8, 152, 122, 4, 153, 123],
      [22, 73, 45, 3, 74, 46],
      [8, 53, 23, 26, 54, 24],
      [12, 45, 15, 28, 46, 16],

      // 28
      [3, 147, 117, 10, 148, 118],
      [3, 73, 45, 23, 74, 46],
      [4, 54, 24, 31, 55, 25],
      [11, 45, 15, 31, 46, 16],

      // 29
      [7, 146, 116, 7, 147, 117],
      [21, 73, 45, 7, 74, 46],
      [1, 53, 23, 37, 54, 24],
      [19, 45, 15, 26, 46, 16],

      // 30
      [5, 145, 115, 10, 146, 116],
      [19, 75, 47, 10, 76, 48],
      [15, 54, 24, 25, 55, 25],
      [23, 45, 15, 25, 46, 16],

      // 31
      [13, 145, 115, 3, 146, 116],
      [2, 74, 46, 29, 75, 47],
      [42, 54, 24, 1, 55, 25],
      [23, 45, 15, 28, 46, 16],

      // 32
      [17, 145, 115],
      [10, 74, 46, 23, 75, 47],
      [10, 54, 24, 35, 55, 25],
      [19, 45, 15, 35, 46, 16],

      // 33
      [17, 145, 115, 1, 146, 116],
      [14, 74, 46, 21, 75, 47],
      [29, 54, 24, 19, 55, 25],
      [11, 45, 15, 46, 46, 16],

      // 34
      [13, 145, 115, 6, 146, 116],
      [14, 74, 46, 23, 75, 47],
      [44, 54, 24, 7, 55, 25],
      [59, 46, 16, 1, 47, 17],

      // 35
      [12, 151, 121, 7, 152, 122],
      [12, 75, 47, 26, 76, 48],
      [39, 54, 24, 14, 55, 25],
      [22, 45, 15, 41, 46, 16],

      // 36
      [6, 151, 121, 14, 152, 122],
      [6, 75, 47, 34, 76, 48],
      [46, 54, 24, 10, 55, 25],
      [2, 45, 15, 64, 46, 16],

      // 37
      [17, 152, 122, 4, 153, 123],
      [29, 74, 46, 14, 75, 47],
      [49, 54, 24, 10, 55, 25],
      [24, 45, 15, 46, 46, 16],

      // 38
      [4, 152, 122, 18, 153, 123],
      [13, 74, 46, 32, 75, 47],
      [48, 54, 24, 14, 55, 25],
      [42, 45, 15, 32, 46, 16],

      // 39
      [20, 147, 117, 4, 148, 118],
      [40, 75, 47, 7, 76, 48],
      [43, 54, 24, 22, 55, 25],
      [10, 45, 15, 67, 46, 16],

      // 40
      [19, 148, 118, 6, 149, 119],
      [18, 75, 47, 31, 76, 48],
      [34, 54, 24, 34, 55, 25],
      [20, 45, 15, 61, 46, 16]
    ];

    var qrRSBlock = function(totalCount, dataCount) {
      var _this = {};
      _this.totalCount = totalCount;
      _this.dataCount = dataCount;
      return _this;
    };

    var _this = {};

    var getRsBlockTable = function(typeNumber, errorCorrectionLevel) {

      switch(errorCorrectionLevel) {
      case QRErrorCorrectionLevel.L :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 0];
      case QRErrorCorrectionLevel.M :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 1];
      case QRErrorCorrectionLevel.Q :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 2];
      case QRErrorCorrectionLevel.H :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 3];
      default :
        return undefined;
      }
    };

    _this.getRSBlocks = function(typeNumber, errorCorrectionLevel) {

      var rsBlock = getRsBlockTable(typeNumber, errorCorrectionLevel);

      if (typeof rsBlock == 'undefined') {
        throw 'bad rs block @ typeNumber:' + typeNumber +
            '/errorCorrectionLevel:' + errorCorrectionLevel;
      }

      var length = rsBlock.length / 3;

      var list = [];

      for (var i = 0; i < length; i += 1) {

        var count = rsBlock[i * 3 + 0];
        var totalCount = rsBlock[i * 3 + 1];
        var dataCount = rsBlock[i * 3 + 2];

        for (var j = 0; j < count; j += 1) {
          list.push(qrRSBlock(totalCount, dataCount) );
        }
      }

      return list;
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // qrBitBuffer
  //---------------------------------------------------------------------

  var qrBitBuffer = function() {

    var _buffer = [];
    var _length = 0;

    var _this = {};

    _this.getBuffer = function() {
      return _buffer;
    };

    _this.getAt = function(index) {
      var bufIndex = Math.floor(index / 8);
      return ( (_buffer[bufIndex] >>> (7 - index % 8) ) & 1) == 1;
    };

    _this.put = function(num, length) {
      for (var i = 0; i < length; i += 1) {
        _this.putBit( ( (num >>> (length - i - 1) ) & 1) == 1);
      }
    };

    _this.getLengthInBits = function() {
      return _length;
    };

    _this.putBit = function(bit) {

      var bufIndex = Math.floor(_length / 8);
      if (_buffer.length <= bufIndex) {
        _buffer.push(0);
      }

      if (bit) {
        _buffer[bufIndex] |= (0x80 >>> (_length % 8) );
      }

      _length += 1;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrNumber
  //---------------------------------------------------------------------

  var qrNumber = function(data) {

    var _mode = QRMode.MODE_NUMBER;
    var _data = data;

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _data.length;
    };

    _this.write = function(buffer) {

      var data = _data;

      var i = 0;

      while (i + 2 < data.length) {
        buffer.put(strToNum(data.substring(i, i + 3) ), 10);
        i += 3;
      }

      if (i < data.length) {
        if (data.length - i == 1) {
          buffer.put(strToNum(data.substring(i, i + 1) ), 4);
        } else if (data.length - i == 2) {
          buffer.put(strToNum(data.substring(i, i + 2) ), 7);
        }
      }
    };

    var strToNum = function(s) {
      var num = 0;
      for (var i = 0; i < s.length; i += 1) {
        num = num * 10 + chatToNum(s.charAt(i) );
      }
      return num;
    };

    var chatToNum = function(c) {
      if ('0' <= c && c <= '9') {
        return c.charCodeAt(0) - '0'.charCodeAt(0);
      }
      throw 'illegal char :' + c;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrAlphaNum
  //---------------------------------------------------------------------

  var qrAlphaNum = function(data) {

    var _mode = QRMode.MODE_ALPHA_NUM;
    var _data = data;

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _data.length;
    };

    _this.write = function(buffer) {

      var s = _data;

      var i = 0;

      while (i + 1 < s.length) {
        buffer.put(
          getCode(s.charAt(i) ) * 45 +
          getCode(s.charAt(i + 1) ), 11);
        i += 2;
      }

      if (i < s.length) {
        buffer.put(getCode(s.charAt(i) ), 6);
      }
    };

    var getCode = function(c) {

      if ('0' <= c && c <= '9') {
        return c.charCodeAt(0) - '0'.charCodeAt(0);
      } else if ('A' <= c && c <= 'Z') {
        return c.charCodeAt(0) - 'A'.charCodeAt(0) + 10;
      } else {
        switch (c) {
        case ' ' : return 36;
        case '$' : return 37;
        case '%' : return 38;
        case '*' : return 39;
        case '+' : return 40;
        case '-' : return 41;
        case '.' : return 42;
        case '/' : return 43;
        case ':' : return 44;
        default :
          throw 'illegal char :' + c;
        }
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qr8BitByte
  //---------------------------------------------------------------------

  var qr8BitByte = function(data) {

    var _mode = QRMode.MODE_8BIT_BYTE;
    var _data = data;
    var _bytes = qrcode.stringToBytes(data);

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _bytes.length;
    };

    _this.write = function(buffer) {
      for (var i = 0; i < _bytes.length; i += 1) {
        buffer.put(_bytes[i], 8);
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrKanji
  //---------------------------------------------------------------------

  var qrKanji = function(data) {

    var _mode = QRMode.MODE_KANJI;
    var _data = data;

    var stringToBytes = qrcode.stringToBytesFuncs['SJIS'];
    if (!stringToBytes) {
      throw 'sjis not supported.';
    }
    !function(c, code) {
      // self test for sjis support.
      var test = stringToBytes(c);
      if (test.length != 2 || ( (test[0] << 8) | test[1]) != code) {
        throw 'sjis not supported.';
      }
    }('\u53cb', 0x9746);

    var _bytes = stringToBytes(data);

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return ~~(_bytes.length / 2);
    };

    _this.write = function(buffer) {

      var data = _bytes;

      var i = 0;

      while (i + 1 < data.length) {

        var c = ( (0xff & data[i]) << 8) | (0xff & data[i + 1]);

        if (0x8140 <= c && c <= 0x9FFC) {
          c -= 0x8140;
        } else if (0xE040 <= c && c <= 0xEBBF) {
          c -= 0xC140;
        } else {
          throw 'illegal char at ' + (i + 1) + '/' + c;
        }

        c = ( (c >>> 8) & 0xff) * 0xC0 + (c & 0xff);

        buffer.put(c, 13);

        i += 2;
      }

      if (i < data.length) {
        throw 'illegal char at ' + (i + 1);
      }
    };

    return _this;
  };

  //=====================================================================
  // GIF Support etc.
  //

  //---------------------------------------------------------------------
  // byteArrayOutputStream
  //---------------------------------------------------------------------

  var byteArrayOutputStream = function() {

    var _bytes = [];

    var _this = {};

    _this.writeByte = function(b) {
      _bytes.push(b & 0xff);
    };

    _this.writeShort = function(i) {
      _this.writeByte(i);
      _this.writeByte(i >>> 8);
    };

    _this.writeBytes = function(b, off, len) {
      off = off || 0;
      len = len || b.length;
      for (var i = 0; i < len; i += 1) {
        _this.writeByte(b[i + off]);
      }
    };

    _this.writeString = function(s) {
      for (var i = 0; i < s.length; i += 1) {
        _this.writeByte(s.charCodeAt(i) );
      }
    };

    _this.toByteArray = function() {
      return _bytes;
    };

    _this.toString = function() {
      var s = '';
      s += '[';
      for (var i = 0; i < _bytes.length; i += 1) {
        if (i > 0) {
          s += ',';
        }
        s += _bytes[i];
      }
      s += ']';
      return s;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // base64EncodeOutputStream
  //---------------------------------------------------------------------

  var base64EncodeOutputStream = function() {

    var _buffer = 0;
    var _buflen = 0;
    var _length = 0;
    var _base64 = '';

    var _this = {};

    var writeEncoded = function(b) {
      _base64 += String.fromCharCode(encode(b & 0x3f) );
    };

    var encode = function(n) {
      if (n < 0) {
        // error.
      } else if (n < 26) {
        return 0x41 + n;
      } else if (n < 52) {
        return 0x61 + (n - 26);
      } else if (n < 62) {
        return 0x30 + (n - 52);
      } else if (n == 62) {
        return 0x2b;
      } else if (n == 63) {
        return 0x2f;
      }
      throw 'n:' + n;
    };

    _this.writeByte = function(n) {

      _buffer = (_buffer << 8) | (n & 0xff);
      _buflen += 8;
      _length += 1;

      while (_buflen >= 6) {
        writeEncoded(_buffer >>> (_buflen - 6) );
        _buflen -= 6;
      }
    };

    _this.flush = function() {

      if (_buflen > 0) {
        writeEncoded(_buffer << (6 - _buflen) );
        _buffer = 0;
        _buflen = 0;
      }

      if (_length % 3 != 0) {
        // padding
        var padlen = 3 - _length % 3;
        for (var i = 0; i < padlen; i += 1) {
          _base64 += '=';
        }
      }
    };

    _this.toString = function() {
      return _base64;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // base64DecodeInputStream
  //---------------------------------------------------------------------

  var base64DecodeInputStream = function(str) {

    var _str = str;
    var _pos = 0;
    var _buffer = 0;
    var _buflen = 0;

    var _this = {};

    _this.read = function() {

      while (_buflen < 8) {

        if (_pos >= _str.length) {
          if (_buflen == 0) {
            return -1;
          }
          throw 'unexpected end of file./' + _buflen;
        }

        var c = _str.charAt(_pos);
        _pos += 1;

        if (c == '=') {
          _buflen = 0;
          return -1;
        } else if (c.match(/^\s$/) ) {
          // ignore if whitespace.
          continue;
        }

        _buffer = (_buffer << 6) | decode(c.charCodeAt(0) );
        _buflen += 6;
      }

      var n = (_buffer >>> (_buflen - 8) ) & 0xff;
      _buflen -= 8;
      return n;
    };

    var decode = function(c) {
      if (0x41 <= c && c <= 0x5a) {
        return c - 0x41;
      } else if (0x61 <= c && c <= 0x7a) {
        return c - 0x61 + 26;
      } else if (0x30 <= c && c <= 0x39) {
        return c - 0x30 + 52;
      } else if (c == 0x2b) {
        return 62;
      } else if (c == 0x2f) {
        return 63;
      } else {
        throw 'c:' + c;
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // gifImage (B/W)
  //---------------------------------------------------------------------

  var gifImage = function(width, height) {

    var _width = width;
    var _height = height;
    var _data = new Array(width * height);

    var _this = {};

    _this.setPixel = function(x, y, pixel) {
      _data[y * _width + x] = pixel;
    };

    _this.write = function(out) {

      //---------------------------------
      // GIF Signature

      out.writeString('GIF87a');

      //---------------------------------
      // Screen Descriptor

      out.writeShort(_width);
      out.writeShort(_height);

      out.writeByte(0x80); // 2bit
      out.writeByte(0);
      out.writeByte(0);

      //---------------------------------
      // Global Color Map

      // black
      out.writeByte(0x00);
      out.writeByte(0x00);
      out.writeByte(0x00);

      // white
      out.writeByte(0xff);
      out.writeByte(0xff);
      out.writeByte(0xff);

      //---------------------------------
      // Image Descriptor

      out.writeString(',');
      out.writeShort(0);
      out.writeShort(0);
      out.writeShort(_width);
      out.writeShort(_height);
      out.writeByte(0);

      //---------------------------------
      // Local Color Map

      //---------------------------------
      // Raster Data

      var lzwMinCodeSize = 2;
      var raster = getLZWRaster(lzwMinCodeSize);

      out.writeByte(lzwMinCodeSize);

      var offset = 0;

      while (raster.length - offset > 255) {
        out.writeByte(255);
        out.writeBytes(raster, offset, 255);
        offset += 255;
      }

      out.writeByte(raster.length - offset);
      out.writeBytes(raster, offset, raster.length - offset);
      out.writeByte(0x00);

      //---------------------------------
      // GIF Terminator
      out.writeString(';');
    };

    var bitOutputStream = function(out) {

      var _out = out;
      var _bitLength = 0;
      var _bitBuffer = 0;

      var _this = {};

      _this.write = function(data, length) {

        if ( (data >>> length) != 0) {
          throw 'length over';
        }

        while (_bitLength + length >= 8) {
          _out.writeByte(0xff & ( (data << _bitLength) | _bitBuffer) );
          length -= (8 - _bitLength);
          data >>>= (8 - _bitLength);
          _bitBuffer = 0;
          _bitLength = 0;
        }

        _bitBuffer = (data << _bitLength) | _bitBuffer;
        _bitLength = _bitLength + length;
      };

      _this.flush = function() {
        if (_bitLength > 0) {
          _out.writeByte(_bitBuffer);
        }
      };

      return _this;
    };

    var getLZWRaster = function(lzwMinCodeSize) {

      var clearCode = 1 << lzwMinCodeSize;
      var endCode = (1 << lzwMinCodeSize) + 1;
      var bitLength = lzwMinCodeSize + 1;

      // Setup LZWTable
      var table = lzwTable();

      for (var i = 0; i < clearCode; i += 1) {
        table.add(String.fromCharCode(i) );
      }
      table.add(String.fromCharCode(clearCode) );
      table.add(String.fromCharCode(endCode) );

      var byteOut = byteArrayOutputStream();
      var bitOut = bitOutputStream(byteOut);

      // clear code
      bitOut.write(clearCode, bitLength);

      var dataIndex = 0;

      var s = String.fromCharCode(_data[dataIndex]);
      dataIndex += 1;

      while (dataIndex < _data.length) {

        var c = String.fromCharCode(_data[dataIndex]);
        dataIndex += 1;

        if (table.contains(s + c) ) {

          s = s + c;

        } else {

          bitOut.write(table.indexOf(s), bitLength);

          if (table.size() < 0xfff) {

            if (table.size() == (1 << bitLength) ) {
              bitLength += 1;
            }

            table.add(s + c);
          }

          s = c;
        }
      }

      bitOut.write(table.indexOf(s), bitLength);

      // end code
      bitOut.write(endCode, bitLength);

      bitOut.flush();

      return byteOut.toByteArray();
    };

    var lzwTable = function() {

      var _map = {};
      var _size = 0;

      var _this = {};

      _this.add = function(key) {
        if (_this.contains(key) ) {
          throw 'dup key:' + key;
        }
        _map[key] = _size;
        _size += 1;
      };

      _this.size = function() {
        return _size;
      };

      _this.indexOf = function(key) {
        return _map[key];
      };

      _this.contains = function(key) {
        return typeof _map[key] != 'undefined';
      };

      return _this;
    };

    return _this;
  };

  var createDataURL = function(width, height, getPixel) {
    var gif = gifImage(width, height);
    for (var y = 0; y < height; y += 1) {
      for (var x = 0; x < width; x += 1) {
        gif.setPixel(x, y, getPixel(x, y) );
      }
    }

    var b = byteArrayOutputStream();
    gif.write(b);

    var base64 = base64EncodeOutputStream();
    var bytes = b.toByteArray();
    for (var i = 0; i < bytes.length; i += 1) {
      base64.writeByte(bytes[i]);
    }
    base64.flush();

    return 'data:image/gif;base64,' + base64;
  };

  //---------------------------------------------------------------------
  // returns qrcode function.

  return qrcode;
}();

// multibyte support
!function() {

  qrcode.stringToBytesFuncs['UTF-8'] = function(s) {
    // http://stackoverflow.com/questions/18729405/how-to-convert-utf8-string-to-byte-array
    function toUTF8Array(str) {
      var utf8 = [];
      for (var i=0; i < str.length; i++) {
        var charcode = str.charCodeAt(i);
        if (charcode < 0x80) utf8.push(charcode);
        else if (charcode < 0x800) {
          utf8.push(0xc0 | (charcode >> 6),
              0x80 | (charcode & 0x3f));
        }
        else if (charcode < 0xd800 || charcode >= 0xe000) {
          utf8.push(0xe0 | (charcode >> 12),
              0x80 | ((charcode>>6) & 0x3f),
              0x80 | (charcode & 0x3f));
        }
        // surrogate pair
        else {
          i++;
          // UTF-16 encodes 0x10000-0x10FFFF by
          // subtracting 0x10000 and splitting the
          // 20 bits of 0x0-0xFFFFF into two halves
          charcode = 0x10000 + (((charcode & 0x3ff)<<10)
            | (str.charCodeAt(i) & 0x3ff));
          utf8.push(0xf0 | (charcode >>18),
              0x80 | ((charcode>>12) & 0x3f),
              0x80 | ((charcode>>6) & 0x3f),
              0x80 | (charcode & 0x3f));
        }
      }
      return utf8;
    }
    return toUTF8Array(s);
  };

}();



/* ---- common ---- */
/* ===== 共用小工具（純函式，不依賴 Tampermonkey） ===== */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitFor(fn, timeout = 8000, step = 200) {
  const t0 = Date.now();
  for (;;) {
    try {
      const v = fn();
      if (v) return v;
    } catch (e) { /* 繼續等 */ }
    if (Date.now() - t0 > timeout) return null;
    await sleep(step);
  }
}

/* 等到內容「穩定」（簽名連續 quiet 毫秒沒變）才回傳，避免抓到還沒填完資料的空殼 */
async function waitStable(sigFn, quiet = 1000, timeout = 15000, step = 300) {
  const t0 = Date.now();
  let last = null;
  let since = Date.now();
  for (;;) {
    let sg = '';
    try { sg = sigFn(); } catch (e) { sg = ''; }
    if (sg !== last) { last = sg; since = Date.now(); }
    if (sg && Date.now() - since >= quiet) return true;
    if (Date.now() - t0 > timeout) return false;
    await sleep(step);
  }
}

const norm = (s) => (s == null ? '' : String(s)).replace(/ /g, ' ').replace(/\s+/g, ' ').trim();

function numFrom(s) {
  const m = /-?\d+(?:\.\d+)?/.exec(String(s == null ? '' : s));
  return m ? parseFloat(m[0]) : null;
}

const z2 = (n) => String(n).padStart(2, '0');

/* 日期寬鬆解析：yyyy/mm/dd、yyyy-mm-dd、yy-mm-dd、民國 yyy/mm/dd、yyyymmdd，後面可接時間 */
function parseDateLoose(s) {
  s = norm(s);
  let m = /(\d{2,4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})/.exec(s);
  if (m) {
    let y = +m[1];
    if (m[1].length === 2) y += 2000;
    else if (m[1].length === 3) y += 1911;
    return { y, mo: +m[2], d: +m[3], rest: s.slice(m.index + m[0].length) };
  }
  m = /^(\d{4})(\d{2})(\d{2})(?!\d)(.*)$/.exec(s);
  if (m) return { y: +m[1], mo: +m[2], d: +m[3], rest: m[4] };
  return null;
}

function parseDT(dateStr, timeStr) {
  const p = parseDateLoose(dateStr);
  if (!p) return null;
  let hh = 0;
  let mm = 0;
  const ts = norm(timeStr) || norm(p.rest);
  let t = /(\d{1,2}):(\d{2})/.exec(ts);
  if (t) { hh = +t[1]; mm = +t[2]; } else if ((t = /^(\d{2})(\d{2})$/.exec(ts))) { hh = +t[1]; mm = +t[2]; } else if ((t = /^(\d{1,2})$/.exec(ts))) { hh = +t[1]; }
  return new Date(p.y, p.mo - 1, p.d, hh, mm, 0);
}

/* 日曆日下限：N 天＝今天加前 N 天（1 天＝今天＋昨天，2 天＝到前天）；0＝從 since（入院時間）那天算起，沒有就不設下限 */
const dayCut = (days, now, since) => (days > 0 ? new Date(now.getFullYear(), now.getMonth(), now.getDate() - days) : since ? new Date(since.getFullYear(), since.getMonth(), since.getDate()) : new Date(0));
const fmtD = (d) => `${d.getFullYear()}/${z2(d.getMonth() + 1)}/${z2(d.getDate())}`;
const fmtDT = (d) => `${fmtD(d)} ${z2(d.getHours())}:${z2(d.getMinutes())}`;

/* 把含 rowspan／colspan 的表格展開成完整的二維陣列（空格補空字串） */
function tableGrid(table) {
  const rows = [...table.rows];
  const grid = rows.map(() => []);
  rows.forEach((tr, r) => {
    let c = 0;
    [...tr.cells].forEach((td) => {
      while (grid[r][c] !== undefined) c++;
      const rs = Math.max(1, td.rowSpan || 1);
      const cs = Math.max(1, td.colSpan || 1);
      const txt = norm(td.textContent);
      for (let i = 0; i < rs && r + i < rows.length; i++) {
        for (let j = 0; j < cs; j++) grid[r + i][c + j] = txt;
      }
      c += cs;
    });
  });
  const width = grid.reduce((m, r) => Math.max(m, r.length), 0);
  return grid.map((r) => Array.from({ length: width }, (_, i) => (r[i] === undefined ? '' : r[i])));
}

/* 讀出表格：標題列＝第一個含 <th> 的列（可用 opts.headerRow 指定） */
function readTable(table, opts) {
  opts = opts || {};
  const grid = tableGrid(table);
  let hr = opts.headerRow;
  if (hr == null) hr = [...table.rows].findIndex((tr) => [...tr.cells].some((c) => c.tagName === 'TH'));
  if (hr < 0) hr = 0;
  const headers = (grid[hr] || []).map(norm);
  const rows = grid.slice(hr + 1).filter((r) => r.some((x) => x));
  return { headers, rows };
}

function colIndex(headers, name) {
  if (name instanceof RegExp) return headers.findIndex((h) => name.test(h));
  const i = headers.indexOf(name);
  return i >= 0 ? i : headers.findIndex((h) => h && h.includes(name));
}

/* 檢查檢驗醫囑：狀態是「已送報告」的不需要再看（報告已在一般報告裡） */
const orderDone = (r) => /已送報告/.test((r && r.status) || '');

/* ---------- 把含表格／換行的 HTML 區塊轉成保留版面的純文字 ---------- */
function blockText(el) {
  if (!el) return '';
  const out = [];
  const BLK = /^(DIV|P|TR|TABLE|LI|UL|OL|H[1-6]|PRE|HR|FORM|TBODY|THEAD)$/;
  const walk = (n, pre) => {
    if (n.nodeType === 3) { out.push(pre ? n.nodeValue : n.nodeValue.replace(/\s+/g, ' ')); return; }
    if (n.nodeType !== 1) return;
    const t = n.tagName;
    if (/^(SCRIPT|STYLE|NOSCRIPT)$/.test(t)) return;
    if (t === 'BR') { out.push('\n'); return; }
    const blk = BLK.test(t);
    if (blk) out.push('\n');
    const isP = pre || t === 'PRE';
    for (const c of n.childNodes) walk(c, isP);
    if (t === 'TD' || t === 'TH') out.push('\u0001');
    if (blk && t !== 'TR') out.push('\n'); // 表格列只在「前面」換行：列與列之間不再多出空白行（空白行會被 reflow 當成段落、把硬折行的句子切斷）
  };
  walk(el, false);
  const lines = out.join('').split('\n').map((l) => l.split('\u0001').map((x) => x.replace(/[ \t ]+/g, ' ').trim()).filter(Boolean).join(' | ')).map((l) => l.replace(/^\|\s*|\s*\|$/g, '').trim());
  const res = [];
  for (const l of lines) { if (l || (res.length && res[res.length - 1])) res.push(l); }
  while (res.length && !res[res.length - 1]) res.pop();
  return res.join('\n');
}

/* ---------- 重排被 HIS 硬換行的文字 ----------
   items：字串或 { t, cutPrev }（cutPrev＝上一行剛好被切在第 80 欄、而且是切在字中間 → 接回去不加空格）。
   規則：空行＝段落分隔並丟掉；新項目（1. / - / > / 標題: / 全大寫標題）、表格列（含 " | "）、
   短句結尾（以 .。;:：結尾且不到 60 字）另起一行；其餘「上一行夠長」的視為自動換行，接回同一行，讓畫面依視窗寬度重排。 */
const ITEM_RE = /^(\d{1,2}\s*[.)、．]|\(\d{1,2}\)|[-•*>＞]|[A-Z][A-Za-z ]{1,38}[:：]|[A-Z][A-Z ]{5,}$|[一-鿿][^ ]{0,12}[:：])/;
function reflow(items) {
  const out = [];
  let cur = null;
  let lastLen = 0;
  for (const it of items) {
    const t = String(typeof it === 'string' ? it : it.t).trim();
    const cutPrev = typeof it === 'object' && it.cutPrev;
    if (!t) { if (cur != null) { out.push(cur); cur = null; } continue; }
    if (cur == null) { cur = t; lastLen = t.length; continue; }
    const brk = !cutPrev && (ITEM_RE.test(t) || t.includes(' | ') || cur.includes(' | ') || /[:：]$/.test(cur) || (/[.。;；]$/.test(cur) && lastLen < 60) || lastLen < 45);
    if (brk) { out.push(cur); cur = t; } else cur += (cutPrev ? '' : ' ') + t;
    lastLen = t.length;
  }
  if (cur != null) out.push(cur);
  return out.join('\n');
}
/* <pre> 原文（每行補到固定寬度、前面多一個空格）→ 重排。startRe：從符合的那一行之後開始 */
function reflowPre(rawText, startRe, Wfix) {
  let raw = String(rawText || '').split('\n');
  if (startRe) { const i = raw.findIndex((l) => startRe.test(l.trim())); if (i >= 0) raw = raw.slice(i + 1); }
  const W = Wfix || Math.max(0, ...raw.map((l) => l.length));
  const items = [];
  let prevFull = false;
  for (const l of raw) {
    const t = l.trim();
    items.push({ t, cutPrev: prevFull && t !== '' && !/^\s/.test(l.slice(1)) });
    prevFull = t !== '' && W >= 60 && l.length >= W && !/\s$/.test(l);
  }
  return reflow(items);
}

/* 只接回「硬折行」、保留其他換行：HIS 的 <pre> 會在固定欄寬（W＝整塊文字最長的一行）折行。
 * 上一行幾乎寫滿（≥ W − 容許）且下一行不是新項目，才接起來；剛好寫滿又沒有尾端空白＝在單字中間被切斷，直接接、不補空白。
 * 清單、診斷、條列這類逐行資料因此不會被亂併。回傳去掉空行後的行陣列。 */
function unwrapLines(lines, W, tol, noMid) {
  const len = (x) => x.replace(/\s+$/, '').length;
  W = W || Math.max(0, ...lines.map(len));
  tol = tol == null ? Math.max(4, Math.round(W * 0.1)) : tol;
  const out = [];
  let prev = null;
  for (const l of lines) {
    const t = l.trim();
    if (!t) { prev = null; continue; }
    if (out.length && prev !== null && W >= 40 && len(prev) >= W - tol && !ITEM_RE.test(t) && !/^\s{2,}/.test(l.slice(1))) {
      const midWord = !noMid && len(prev) >= W && !/\s$/.test(prev) && /[A-Za-z0-9]$/.test(prev) && /^[A-Za-z0-9]/.test(t);
      out[out.length - 1] += (midWord ? '' : ' ') + t;
    } else out.push(t);
    prev = l;
  }
  return out;
}

/* 舊資料（整段被壓成一行、用 " > " 分項）的補救排版 */
/* 報告裡的「真表格」（≥3 欄、≥2 列，例如血液培養的菌種表）轉成 markdown 表格。
 * 表頭是空白的欄（HIS 用來放單位，例如「COLONY COUNT」後面那格放 /ML）併進左邊最近的有標題欄；全空的列略過。不夠格的表格回傳 null（照一般文字處理） */
function tableMd(table) {
  const rows = [...table.rows].map((tr) => [...tr.cells].map((c) => norm(c.textContent))).filter((r) => r.some(Boolean));
  if (rows.length < 2) return null;
  const w = Math.max(...rows.map((r) => r.length));
  const hdr = Array.from({ length: w }, (_, j) => rows[0][j] || '');
  if (!hdr[0] && !hdr.some(Boolean)) return null;
  const target = [];
  let last = -1;
  hdr.forEach((h, j) => { if (h) { last = j; target[j] = j; } else target[j] = last; });
  const keep = hdr.map((h, j) => j).filter((j) => hdr[j]);
  if (keep.length < 3) return null;
  const line = (r) => '| ' + keep.map((j) => r.map((v, k) => (target[k] === j ? v : '')).filter(Boolean).join(' ').replace(/\|/g, '/')).join(' | ') + ' |';
  const body = rows.slice(1).map((r) => line(Array.from({ length: w }, (_, k) => r[k] || '')));
  return [line(hdr), '|' + keep.map(() => '---').join('|') + '|', ...body].join('\n');
}
/* 報告內文：先把真表格換成 markdown 表格，再轉文字 */
function reportText(box) {
  if (!box) return '';
  const c = box.cloneNode(true);
  for (const t of [...c.querySelectorAll('table')].filter((x) => !x.querySelector('table'))) {
    const md = tableMd(t);
    if (!md) continue;
    const d = t.ownerDocument.createElement('div');
    for (const ln of md.split('\n')) { const e = t.ownerDocument.createElement('div'); e.textContent = '\u0005' + ln + '\u0005'; d.appendChild(e); } // 前後夾記號：blockText 會把行首行尾的「|」當成儲存格邊界去掉，取回文字後再拿掉記號
    t.replaceWith(d);
  }
  return blockText(c).replace(/\u0005/g, '');
}

function fmtReportText(t) {
  t = String(t == null ? '' : t);
  if (t.includes('\n') || !/\s>\s/.test(t)) return t;
  return t.split(/\s+>\s+/).map((x) => x.trim()).filter(Boolean).join('\n• ').replace(/^/, '• ');
}

/* ---------- 檢驗高低判斷 ----------
   醫院在累積報告把異常值標成紅字（不分高低）。方向用常見成人參考範圍判斷：超出就看超出哪一邊，
   範圍內卻被醫院標紅（例如依性別／年齡的不同範圍）就以範圍中點為界；沒有參考範圍的項目只標「異常」。 */
const LAB_REF = {
  WBC: [4, 10], HGB: [12, 17], HCT: [36, 50], PLT: [150, 400], SEG: [40, 75], LYM: [20, 45], BAND: [0, 5], 'INR(PT)': [0.9, 1.2], PT: [9.5, 12.5], APTT: [25, 37],
  NA: [135, 145], K: [3.5, 5.1], CL: [98, 107], CREA: [0.6, 1.3], 'eGFR(EPI)': [60, 999], BUN: [7, 20], CA: [8.6, 10.3], IP: [2.5, 4.5], UA: [3.5, 7.2], GLU: [70, 110], ALB: [3.5, 5.2],
  ALT: [0, 40], AST: [0, 40], BILIT: [0.2, 1.2], CRP: [0, 0.5], LDH: [120, 250], TP: [6, 8.3], CHOL: [0, 200], ALKP: [40, 130],
};
/* 回傳 'H'｜'L'｜'!'（醫院標異常但無法判斷方向）｜''（正常） */
function labDir(col, val, red) {
  const v = numFrom(val);
  let r = LAB_REF[String(col || '').trim()];
  // WBC、PLT 在榮總是用 /μL（例如 6650、359000），不是 ×10³/μL：值 ≥ 1000 時範圍放大 1000 倍
  if (r && /^(WBC|PLT)$/.test(String(col).trim()) && v != null && v >= 1000) r = [r[0] * 1000, r[1] * 1000];
  if (red == null) { // 這張表沒有紅字資訊 → 只能靠內建範圍
    if (v == null || !r) return '';
    return v > r[1] ? 'H' : v < r[0] ? 'L' : '';
  }
  if (!red) return '';
  if (v == null || !r) return '!';
  if (v > r[1]) return 'H';
  if (v < r[0]) return 'L';
  return r[1] < 999 && v >= (r[0] + r[1]) / 2 ? 'H' : 'L';
}

/* 引流明細有沒有資料（NIS 的「引流明細」若只有標題列沒有數值就是「無」） */
const DRAIN_RE = /引流|drain|\bJP\b|J-P|hemovac|胸管|chest\s*tube|penrose|ptcd|t-tube/i;
function hasDrain(nis, dates) {
  if (!nis || !nis.days) return null;
  const keys = (nis.order || []).filter((k) => DRAIN_RE.test(k));
  for (const k of keys) {
    const tail = k.split('／').pop();
    for (const d of dates || Object.keys(nis.days)) {
      const v = nis.days[d] && nis.days[d][k];
      if (v != null && String(v).trim() && String(v).trim() !== tail && !/^-+$/.test(String(v).trim())) return true;
    }
  }
  return false;
}

const trendArrow = (prev, cur) => {
  const a = numFrom(prev);
  const b = numFrom(cur);
  if (a == null || b == null) return '';
  if (Math.abs(b - a) < 1e-9) return '→';
  return b > a ? '↑' : '↓';
};

const mdEsc = (s) => String(s == null ? '' : s).replace(/\|/g, '／').replace(/\r?\n/g, ' ');
function mdTable(headers, rows) {
  if (!rows.length) return '（無資料）';
  return [
    '| ' + headers.map(mdEsc).join(' | ') + ' |',
    '|' + headers.map(() => '---').join('|') + '|',
    ...rows.map((r) => '| ' + r.map(mdEsc).join(' | ') + ' |'),
  ].join('\n');
}



/* ---- appsscript ---- */
const APPS_SCRIPT_SRC = "// 查房卡中繼窗口：只收發「密文」，沒有金鑰解不開；請勿手動改 TOKEN 以外的內容\nvar TOKEN = '__TOKEN__';\nvar SHEET_NAME = 'cards';\nvar MAX_CT = 49000; // 儲存格上限 5 萬字\n\nfunction json_(o) {\n  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);\n}\nfunction sheet_() {\n  var ss = SpreadsheetApp.getActiveSpreadsheet();\n  var sh = ss.getSheetByName(SHEET_NAME);\n  if (!sh) {\n    sh = ss.insertSheet(SHEET_NAME);\n    sh.getRange('A:A').setNumberFormat('@');\n    sh.getRange('D:D').setNumberFormat('@');\n    sh.appendRow(['id', 'updated', 'expires', 'ciphertext']);\n  }\n  return sh;\n}\nfunction purge_(sh, now) {\n  var n = sh.getLastRow();\n  if (n < 2) return;\n  var exp = sh.getRange(2, 3, n - 1, 1).getValues();\n  for (var i = exp.length - 1; i >= 0; i--) {\n    if (+exp[i][0] < now) sh.deleteRow(i + 2);\n  }\n}\nfunction findRow_(sh, id) {\n  var n = sh.getLastRow();\n  if (n < 2) return 0;\n  var ids = sh.getRange(2, 1, n - 1, 1).getValues();\n  for (var i = 0; i < ids.length; i++) if (String(ids[i][0]) === id) return i + 2;\n  return 0;\n}\nfunction handle_(q) {\n  var now = Date.now();\n  var sh = sheet_();\n  purge_(sh, now);\n  var n = sh.getLastRow();\n  if (q.op === 'put') {\n    if (!/^c[0-9a-f]{16}$/.test(String(q.id || '')) || typeof q.ct !== 'string' || !q.ct || q.ct.length > MAX_CT) return { ok: false, err: 'bad-input' };\n    var ttl = Math.min(Math.max(+q.ttl || 12, 1), 8760); // 最長 1 年；腳本傳 8760＝留到使用者在手機上刪除\n    var row = [q.id, now, now + ttl * 3600000, q.ct];\n    var at = findRow_(sh, q.id);\n    if (at) sh.getRange(at, 1, 1, 4).setValues([row]);\n    else sh.appendRow(row);\n    return { ok: true };\n  }\n  if (q.op === 'list') {\n    // since：只回傳「更新時間比 since 新」的列（手機只下載新的）；沒給 since＝全部。now／n 讓手機知道伺服器時間與總列數\n    var since = +q.since || 0;\n    var meta = n >= 2 ? sh.getRange(2, 1, n - 1, 2).getValues() : [];\n    var out = [];\n    for (var i = 0; i < meta.length; i++) {\n      if (+meta[i][1] > since) out.push({ id: String(meta[i][0]), ts: +meta[i][1], ct: String(sh.getRange(i + 2, 4, 1, 1).getValues()[0][0]) });\n    }\n    return { ok: true, now: now, n: meta.length, rows: out };\n  }\n  if (q.op === 'del') {\n    var d = findRow_(sh, String(q.id || ''));\n    if (d) sh.deleteRow(d);\n    return { ok: true };\n  }\n  if (q.op === 'clear') {\n    if (n >= 2) sh.deleteRows(2, n - 1);\n    return { ok: true };\n  }\n  return { ok: false, err: 'bad-op' };\n}\nfunction run_(q) {\n  if (!q || q.t !== TOKEN) return { ok: false, err: 'auth' };\n  var lock = LockService.getScriptLock();\n  lock.waitLock(15000);\n  try { return handle_(q); } finally { lock.releaseLock(); }\n}\nfunction doPost(e) {\n  var out;\n  try { out = run_(JSON.parse(e.postData.contents)); } catch (err) { out = { ok: false, err: String(err) }; }\n  return json_(out);\n}\n// GET 只提供「檢查網址有沒有部署成功」和備援讀取\nfunction doGet(e) {\n  var p = (e && e.parameter) || {};\n  if (p.op === 'list') return json_(run_({ t: p.t, op: 'list', since: p.since }));\n  return json_({ ok: true, msg: 'hwh-relay' });\n}\n// 選用：執行一次，每小時自動清掉過期的列（不執行也行，每次呼叫時都會順便清）\nfunction installPurgeTrigger() { ScriptApp.newTrigger('purgeNow').timeBased().everyHours(1).create(); }\nfunction purgeNow() {\n  var lock = LockService.getScriptLock();\n  lock.waitLock(15000);\n  try { purge_(sheet_(), Date.now()); } finally { lock.releaseLock(); }\n}\n";

/* ---- nursing ---- */
/* ===== 護理紀錄 PDF 解析器（純函式，輸入為 pdf.js 的文字項目） =====
 * pagesItems: Array<Array<{x:number,y:number,str:string}>>，每頁一個陣列
 * 版面（595x792pt）：頁首含院名、標題、病人姓名／出生日期／病歷號（全部丟掉）；
 * 欄位標題列：記錄時間 | 病房 | 床號 | 記錄內容 | 記錄人員；頁尾「第 N 頁 / EMR 19」。
 * 只保留：記錄時間、病房、床號、記錄內容。記錄人員、頁首、頁尾一律不輸出。
 */
function nursingPageRecords(items) {
  // 1) 找欄位標題列
  const find = (s) => items.find((i) => i.str.trim() === s);
  const hTime = find('記錄時間');
  const hWard = find('病房');
  const hBed = find('床號');
  const hNurse = find('記錄人員');
  if (!hTime || !hWard || !hBed || !hNurse) return { records: [], cont: [], ok: false };
  const yHead = hTime.y;
  const xWard = hWard.x - 6;
  const xBed = hBed.x - 6;
  const xContent = hBed.x + 14;
  const xNurse = hNurse.x - 8;
  // 2) 只取標題列以下、頁尾以上的項目
  const body = items.filter((i) => i.str.trim() !== '' && i.y < yHead - 3 && i.y > 60);
  const colOf = (x) => (x < xWard ? 'time' : x < xBed ? 'ward' : x < xContent ? 'bed' : x < xNurse ? 'content' : 'nurse');
  // 3) 以日期項目切出每筆紀錄的起點
  const dateRe = /^\d{4}\/\d{2}\/\d{2}$/;
  const timeRe = /^\d{1,2}:\d{2}$/;
  const starts = body
    .filter((i) => colOf(i.x) === 'time' && dateRe.test(i.str.trim()))
    .sort((a, b) => b.y - a.y);
  /* 把同一列的項目併成一行，再決定「真正的換行」：PDF 版面會把長句在欄寬處硬折行，
   * 那種行的右邊界貼著欄位右緣（接近記錄人員欄）；護理師自己按的換行，上一行通常寫不滿。
   * 有 w（項目寬度）時，寫滿的行直接接到下一行（英數相接補一個空白）；沒有 w 就保留全部換行。 */
  const limit = xNurse - 22;
  const lineJoin = (its) => {
    const sorted = its.slice().sort((a, b) => b.y - a.y || a.x - b.x);
    const lines = [];
    for (const it of sorted) {
      const last = lines[lines.length - 1];
      if (last && Math.abs(last.y - it.y) <= 2.5) last.parts.push(it);
      else lines.push({ y: it.y, parts: [it] });
    }
    const phys = lines.map((l) => {
      const ps = l.parts.sort((a, b) => a.x - b.x);
      return { text: ps.map((p) => p.str).join('').replace(/\s+$/g, ''), full: ps.every((p) => typeof p.w === 'number') && Math.max(...ps.map((p) => p.x + p.w)) >= limit };
    });
    const out = [];
    let carry = false;
    for (const l of phys) {
      if (out.length && (carry || /^[，。、；：）！？,.;:)!?]/.test(l.text.trimStart()))) {
        const prev = out.pop();
        const sp = /[A-Za-z0-9,.;:)%]$/.test(prev) && /^[A-Za-z0-9(]/.test(l.text.trimStart()) ? ' ' : '';
        out.push(prev + sp + l.text.trimStart());
      } else out.push(l.text);
      carry = l.full;
    }
    return out;
  };
  const yTop = starts.length ? starts[0].y + 6 : yHead;
  // 沒有日期起點之前的內容，屬於上一頁最後一筆（續行）
  const contItems = body.filter((i) => i.y > (starts.length ? starts[0].y + 6 : -1) && colOf(i.x) === 'content');
  const records = starts.map((s, k) => {
    const yHi = s.y + 6;
    const yLo = k + 1 < starts.length ? starts[k + 1].y + 6 : 0;
    const inRec = body.filter((i) => i.y <= yHi && i.y > yLo);
    const timeItem = inRec.find((i) => colOf(i.x) === 'time' && timeRe.test(i.str.trim()));
    const ward = inRec.filter((i) => colOf(i.x) === 'ward').map((i) => i.str.trim()).join('');
    const bed = inRec.filter((i) => colOf(i.x) === 'bed').map((i) => i.str.trim()).join('');
    const content = lineJoin(inRec.filter((i) => colOf(i.x) === 'content')).join('\n').trim();
    return { date: s.str.trim(), time: timeItem ? timeItem.str.trim() : '', ward, bed, content };
  });
  return { records, cont: lineJoin(contItems), ok: true, yTop };
}

/* 從頁首（標題列上方）取出病人自己的姓名／病歷號／出生日期，只用來「遮蔽」內文，
 * 絕不輸出。轉床、轉科之類的紀錄內文常會重複出現姓名與病歷號。 */
function extractBanner(items) {
  const hTime = items.find((i) => i.str.trim() === '記錄時間');
  if (!hTime) return null;
  const band = items
    .filter((i) => i.y > hTime.y + 3 && i.y < hTime.y + 25 && i.str.trim() !== '')
    .sort((a, b) => a.x - b.x)
    .map((i) => i.str.trim());
  const text = band.join(' ');
  const name = (/姓名\s*[:：]\s*([^\[\s]+)/.exec(text) || [])[1] || '';
  const mrn = (/病歷號\s*[:：]?\s*(\d+)/.exec(text) || [])[1] || '';
  const birth = (/出生日期\s*[:：]\s*(民國\s*\d+\s*年\s*\d+\s*月\s*\d+\s*日)/.exec(text) || [])[1] || '';
  return { name, mrn, birth };
}

function parseNursingPages(pagesItems) {
  const all = [];
  let phi = { name: '', mrn: '', birth: '' };
  for (const items of pagesItems) {
    const b = extractBanner(items);
    if (b) phi = { name: b.name || phi.name, mrn: b.mrn || phi.mrn, birth: b.birth || phi.birth };
    const r = nursingPageRecords(items);
    if (!r.ok) continue;
    if (r.cont.length && all.length) {
      const last = all[all.length - 1];
      last.content = (last.content + '\n' + r.cont.join('\n')).trim();
    }
    for (const rec of r.records) all.push(rec);
  }
  return { records: all, phi };
}

function toLocalDate(rec) {
  const m = /^(\d{4})\/(\d{2})\/(\d{2})$/.exec(rec.date);
  const t = /^(\d{1,2}):(\d{2})$/.exec(rec.time || '00:00');
  if (!m) return null;
  return new Date(+m[1], +m[2] - 1, +m[3], t ? +t[1] : 0, t ? +t[2] : 0, 0);
}

/* 血品規則：含「血品」的紀錄，依 mode 處理
 *  'before'（預設）：刪掉「血品」之前的文字，保留「血品」及其後
 *  'through'：連同「血品」二字一起刪
 *  'after'：保留到「血品」，刪掉其後
 *  'drop'：整筆不要
 *  'off'：不處理 */
function applyBloodRule(content, mode) {
  if (!mode || mode === 'off') return content;
  const idx = content.indexOf('血品');
  if (idx < 0) return content;
  if (mode === 'drop') return null;
  if (mode === 'through') return content.slice(idx + 2).replace(/^[\s:：]+/, '');
  if (mode === 'after') return content.slice(0, idx + 2);
  return content.slice(idx);
}

/* 遮蔽：頁首取得的病人姓名、病歷號、出生日期（出現在內文就換掉），
 * 加上「姓名:」「病歷號:」後的文字與身分證格式。 */
/* 遮蔽醫療人員姓名／代碼（報告醫師、Reported By、手術結尾的助手／指導醫師、治療處置註記的「醫師姓名／醫師燈號」、DOC 代碼）。
 * 「主刀」維持原樣（使用者要保留）：主刀的「姓名 DOC代碼」靠 lookbehind 跳過。 */
function scrubStaff(s) {
  const keep = [];
  const stash = (m) => { keep.push(m); return `\u0002${keep.length - 1}\u0003`; };
  return String(s)
    .replace(/主刀\s*[:：]\s*[一-鿿·A-Za-z ,.\-]{2,30}?\s*DOC\d{4}[A-Z]/g, stash) // 主刀（姓名＋代碼）原樣保留
    .replace(/(報告醫師|操作醫師|判讀醫師|監督醫師|審核醫師|檢查醫師|報告者)\s*[:：]\s*(?:\|\s*)?[^|\n]*/g, '$1:[已遮蔽] ')
    .replace(/(Report(?:ed)?\s*DR)\s*[:：]\s*[A-Za-z][A-Za-z .,\-]*?(?=\s*(?:Tel|\n|$))/gi, '$1:[已遮蔽]')
    .replace(/(Reported By)\s+[^\n(/]*?(?=\s*(?:\(|\/|\n|$))/g, '$1 [已遮蔽]')
    .replace(/\(\s*by\s+[^)\n]{2,60}\)/gi, '(by [已遮蔽])')
    .replace(/\(License\s*#?\s*:?\s*[\w-]+\)/gi, '')
    .replace(/(Reported By \[已遮蔽\])\s*\/\s*\w{3,6}(?:\(\d+\))?/g, '$1')
    .replace(/醫師姓名\s*[:：]\s*[一-鿿·]{2,4}?(?=門診|科別|日期|診間|科代|備註|醫師燈號|[^一-鿿·]|$)/g, '醫師姓名:[已遮蔽]')
    .replace(/醫師燈號\s*[:：]\s*DOC\d{4}[A-Z]/g, '醫師燈號:[已遮蔽]')
    .replace(/\b(?:CR|VS|PGY\d?|R\d|Intern|Clerk)\s+DOC\d{4}[A-Z]\s+[A-Za-z][A-Za-z.\-]*(?:\s+[A-Za-z][A-Za-z.\-]*){0,3}/g, '[醫師]')
    .replace(/[一-鿿·]{2,4}\s*DOC\d{4}[A-Z]/g, '[醫師]')
    .replace(/\bDOC\d{4}[A-Z]\b/g, '[醫師]')
    .replace(/\u0002(\d+)\u0003/g, (m, i) => keep[+i]);
}

function scrubText(s, phi) {
  let t = scrubStaff(s);
  if (phi) {
    if (phi.name && phi.name.length >= 2) t = t.split(phi.name).join('[姓名]');
    if (phi.mrn && phi.mrn.length >= 5) t = t.split(phi.mrn).join('[病歷號]');
    if (phi.birth) t = t.split(phi.birth).join('[生日]');
  }
  return t
    .replace(/(姓名|病人姓名)\s*[:：]\s*(?!\[已遮蔽\])\S+/g, '$1:[已遮蔽]')
    .replace(/(病歷號|病歷號碼)\s*[:：]?\s*\d{5,}/g, '$1:[已遮蔽]')
    .replace(/(Hx|病歷號|病歷號碼)\s*[:：]\s*\d{6,}/gi, '$1:[已遮蔽]') // 含捐贈者病歷號
    .replace(/(病理號|病理編號)\s*[:：]?\s*[A-Za-z]?\d[\w-]{4,}/g, '$1:[已遮蔽]')
    .replace(/\b[A-Z][12]\d{8}\b/g, '[ID]');
}

function filterNursing(records, opts) {
  const o = Object.assign({ now: new Date(), hours: 24, bloodMode: 'before', phi: null }, opts || {});
  const since = o.hours > 0 ? new Date(o.now.getTime() - o.hours * 3600 * 1000) : (o.since || new Date(0)); // hours=0＝本次住院全部（since＝入院時間）
  const out = [];
  for (const r of records) {
    const d = toLocalDate(r);
    if (!d || d < since || d > o.now) continue;
    let c = applyBloodRule(r.content, o.bloodMode);
    if (c === null) continue;
    c = scrubText(c, o.phi);
    out.push({ time: r.date + ' ' + r.time, ward: r.ward, bed: r.bed, content: c });
  }
  out.sort((a, b) => (a.time < b.time ? -1 : a.time > b.time ? 1 : 0));
  return out;
}

/* ===== NIS「入院評估PDF」：版面沒有固定欄位，所以先整頁文字依座標還原成一行一行，再把姓名／病歷號／生日等行拿掉並遮蔽 ===== */

// 護理入院評估只留要的欄位（其餘整行丟掉）：沒有標籤開頭的行（換行接續）跟著前一個標籤行走
const NA_KEEP = /^(進入方式|入院原因|診斷|居住方式|家庭狀況|子女數|溝通語言|溝通方式|過去病史|過敏史|家族病史|過去住院記錄|過去手術記錄|吸菸|嚼檳榔|身高體重|體重變化|意識狀態|昏迷指數|鎮靜指數|簡式健康量表)/;
const NA_DROP = /^(入院時間|入院方式|聯絡人|電話|主要照顧者|成癮藥物|跌倒危險因子|壓損危險因子|飲食方式|食慾|口腔評估|排便|習慣|性狀|進食|穿衣|床上活動|肌力|氧合評估|生命徵象|睡眠習慣|視力|其他感覺異常|評估|疼痛評估|疾病是否造成|的改變|與家人|疾病或住院|此次誘發因素|性功能|陰道分泌物|曾經有自殺|仍有自殺|出現暴力|壓力|需要宗教|入院評估資料來源)/;
// 一筆 rec ＝ { t:整行文字, cells:[{x,t}] }（cells 是同一行裡間隔較大的欄位，沒有座標就只有一格）
function selectNurseAdm(recs) {
  const out = []; let head = null, keep = false;
  for (const r0 of recs) {
    let r = { t: r0.t, cells: (r0.cells && r0.cells.length ? r0.cells : [{ x: 0, t: r0.t }]).map((c) => ({ x: c.x, t: c.t })) };
    if (/^\d{1,2}\s*[.．]\s*\S/.test(r.t)) { head = { t: r.t, head: true, cells: [] }; keep = false; continue; }
    if (/^入院方式/.test(r.t)) { // 只留「進入方式」之後
      const t2 = r.t.replace(/^入院方式.*?(?=進入方式)/, '');
      if (t2 !== r.t) { const ci = r.cells.findIndex((c) => /^進入方式/.test(c.t)); r = { t: t2, cells: ci >= 0 ? r.cells.slice(ci) : [{ x: r.cells[0].x, t: t2 }] }; }
    }
    if (NA_KEEP.test(r.t)) keep = true; else if (NA_DROP.test(r.t) && !/^進入方式/.test(r.t)) keep = false; // 其餘＝接續行
    if (/^進入方式/.test(r.t)) keep = true;
    if (!keep) continue;
    if (/\s+心理社會評估\s/.test(r.t)) {
      const t2 = r.t.replace(/\s+心理社會評估\s.*$/, ''); const ci = r.cells.findIndex((c) => /^心理社會評估/.test(c.t));
      r = { t: t2, cells: ci > 0 ? r.cells.slice(0, ci) : [{ x: r.cells[0].x, t: t2 }] };
    }
    if (head) { out.push(head); head = null; }
    out.push(r);
  }
  return out;
}
function filterNurseAdmLines(lines) { return selectNurseAdm(lines.map((t) => ({ t }))).map((r) => r.t); }

// ---- 整理成「分類／項目／內容」表格 ----
const NA_LABELS = ['進入方式', '入院原因', '診斷', '不明原因發燒', '旅遊史', '職業別', '接觸史', '群聚', '居住方式', '宗教', '家庭狀況', '教育程度', '子女數', '職業', '溝通語言', '溝通方式', '過去病史', '過敏史', '家族病史', '最近服藥情形', '過去住院記錄', '過去手術記錄', '吸菸(煙)', '吸菸', '飲酒', '嚼檳榔', '身高體重', '體重變化', '飲食習慣', '意識狀態', '昏迷指數(GCS)', '昏迷指數', '鎮靜指數', '簡式健康量表', '病人主訴', '睡眠困難', '感覺緊張或不安', '覺得容易苦惱或動怒', '感覺憂鬱、心情低落', '覺得比不上別人', '總分', '有自殺的想法'];
const NA_GROUPS = { 不明原因發燒: 1, 簡式健康量表: 1 }; // 群組標題：不單獨成列，底下各項目前面加上它
const NA_RE = new RegExp('(^|[\\s\\u0001])(' + NA_LABELS.slice().sort((x, y) => y.length - x.length).map((x) => x.replace(/[()]/g, '\\$&')).join('|') + ')(?=\\s|[:：]|\\u0001|$)', 'g');
const isCJK = (ch) => /[\u3400-\u9fff\u3000-\u303f\uff00-\uffef]/.test(ch || '');
const naJoin = (a, b) => (!a ? b : !b ? a : (isCJK(a.slice(-1)) && isCJK(b[0]) && !/^(?:職業別|接觸史|旅遊史|群\s*聚)\s*[:：]/.test(b) ? a + b : a + ' ' + b)); // 換行接續：中文接中文不補空格，但遇到新的「項目:」就是新項目
function nurseAdmRows(recs) {
  const rows = []; let sec = '';
  let i = 0;
  while (i < recs.length) {
    const r = recs[i];
    if (r.head) { sec = r.t.replace(/^\d{1,2}\s*[.．]\s*/, '').trim(); i++; continue; }
    const blk = [r]; i++;
    while (i < recs.length && !recs[i].head && !(NA_KEEP.test(recs[i].t) || /^進入方式/.test(recs[i].t))) blk.push(recs[i++]);
    const anchors = blk[0].cells.map((c) => c.x); const col = blk[0].cells.map((c) => c.t); let last = col.length - 1;
    for (const c of blk.slice(1)) {
      for (const cell of c.cells) {
        NA_RE.lastIndex = 0; const lab = NA_RE.exec(cell.t.replace(/群\s+聚/g, '群聚')); NA_RE.lastIndex = 0;
        if (lab && lab.index === 0 && /^(?:[^\s:：]{1,12})\s*[:：]/.test(cell.t.replace(/群\s+聚/g, '群聚'))) { col.push(cell.t); anchors.push(cell.x); last = col.length - 1; continue; } // 「項目:內容」開頭＝新項目
        let bi = -1, bd = 7; anchors.forEach((x, k) => { const d = Math.abs(x - cell.x); if (d <= bd) { bd = d; bi = k; } }); // 同樣靠左時取最近出現的那欄
        if (bi < 0) bi = last; col[bi] = naJoin(col[bi], cell.t); last = bi;
      }
    }
    const S = col.join('\u0001').replace(/群\s+聚/g, '群聚');
    const hits = []; NA_RE.lastIndex = 0; let m;
    while ((m = NA_RE.exec(S))) hits.push({ k: m[2], s: m.index + m[1].length, e: m.index + m[1].length + m[2].length });
    let grp = '';
    hits.forEach((h, n) => {
      let v = S.slice(h.e, n + 1 < hits.length ? hits[n + 1].s : S.length).replace(/\u0001/g, ' ').replace(/^\s*[:：]\s*/, '').replace(/\s+/g, ' ').trim();
      if (NA_GROUPS[h.k]) { grp = h.k; if (!v) return; }
      if (NA_GROUPS[h.k] && v) rows.push([sec, h.k, v.slice(0, 600)]);
      else rows.push([sec, (grp && !NA_GROUPS[h.k] ? grp + ' / ' : '') + h.k.replace(/\(煙\)$/, ''), v.slice(0, 600)]);
    });
  }
  return rows.slice(0, 80);
}
function nurseAdmTableMd(rows) {
  if (!rows || !rows.length) return '';
  const e = (x) => String(x == null ? '' : x).replace(/\|/g, '\\|').replace(/\n/g, ' ');
  let last = null;
  return '| 分類 | 項目 | 內容 |\n|---|---|---|\n' + rows.map((r) => { const s = r[0] === last ? '' : r[0]; last = r[0]; return '| ' + e(s) + ' | ' + e(r[1]) + ' | ' + e(r[2]) + ' |'; }).join('\n');
}

// 護理入院評估 PDF：把 pdf.js 的文字（含座標）還原成一行一行，去掉個資，只留要的欄位
function parseNurseAdmPages(pagesItems) {
  const phi = { name: '', mrn: '', birth: '' };
  const pages = [];
  for (const items of pagesItems) {
    const sorted = items.filter((i) => String(i.str).trim() !== '').slice().sort((a, b) => b.y - a.y || a.x - b.x);
    const lines = [];
    for (const it of sorted) {
      const last = lines[lines.length - 1];
      if (last && Math.abs(last.y - it.y) <= 2.5) last.parts.push(it); else lines.push({ y: it.y, parts: [it] });
    }
    pages.push(lines.map((l) => {
      const ps = l.parts.sort((a, b) => a.x - b.x); let t = ''; const cells = [];
      ps.forEach((p, k) => {
        const prev = ps[k - 1]; const gap = prev && typeof prev.w === 'number' ? p.x - (prev.x + prev.w) : 0;
        t += (k && gap > 3 && !/\s$/.test(t) && !/^\s/.test(p.str) ? ' ' : '') + p.str;
        const cur = cells[cells.length - 1];
        if (cur && gap <= 5) cur.t += (gap > 3 && !/\s$/.test(cur.t) && !/^\s/.test(p.str) ? ' ' : '') + p.str; else cells.push({ x: p.x, t: p.str });
      });
      cells.forEach((c) => { c.t = c.t.trim(); });
      return { t: t.replace(/\s+$/g, '').replace(/^\s+/, ''), cells: cells.filter((c) => c.t) };
    }).filter((r) => r.t));
  }
  const all = pages.flat().map((r) => r.t).join('\n');
  const m = (re) => (re.exec(all) || [])[1] || '';
  phi.name = m(/(?:病人)?姓名\s*[:：]?\s*([^\s\[:：]{2,5})/); phi.mrn = m(/病歷號(?:碼)?\s*[:：]?\s*(\d{5,})/);
  phi.birth = m(/出生日期\s*[:：]?\s*(民國\s*\d+\s*年\s*\d+\s*月\s*\d+\s*日|\d{4}[\/-]\d{1,2}[\/-]\d{1,2})/);
  const seen = new Map(); for (const pg of pages) for (const r of new Set(pg.map((x) => x.t))) seen.set(r, (seen.get(r) || 0) + 1);
  const clean = (t) => scrubText(t, phi).replace(/\[醫師\]\s*[一-鿿·]{2,4}/g, '[醫師]').replace(/(主要照顧者)\s*[^\s,，:：]{2,5}(?=\s*[,，]\s*關係)/g, '$1 [姓名]').replace(/(?<!\d)(?:09\d{2}-?\d{3}-?\d{3}|0\d{1,2}-\d{3,4}-\d{3,4})(?!\d)/g, '[電話]');
  const out = [];
  for (const pg of pages) {
    for (const r of pg) {
      const t = r.t;
      if (/(姓名|病歷號|出生日期|身分證|身份證|聯絡電話|手機)/.test(t)) continue; // 個資行整行不要
      if (/(評估人|列印人|列印時間|聯絡人\s*\d?)/.test(t) || /^電話\s*\d?\s*[:：]/.test(t)) continue; // 護理人員／列印頁尾、家屬聯絡人與電話
      if (/^第\s*\d+\s*頁/.test(t) || /^EMR\s*\d+/i.test(t)) continue; // 頁尾
      if (pages.length > 1 && seen.get(t) === pages.length && t.length < 40) continue; // 每一頁都有的頁首
      out.push({ t: clean(t), cells: r.cells.map((c) => ({ x: c.x, t: clean(c.t) })) });
    }
  }
  const selR = selectNurseAdm(out);
  const picked = selR.length > 0;
  const rows = picked ? nurseAdmRows(selR) : [];
  return { lines: out.map((r) => r.t), sel: (picked ? selR : out).map((r) => r.t), rows, picked, phi, pages: pages.length };
}



/* ---- parsers ---- */
/* ===== 頁面解析器：只讀 DOM，輸入 document，輸出純資料 ===== */

/* 取最內層的表格（避免外層版面表格把內層的 th 也算進來） */
function leafTables(doc) {
  return [...doc.querySelectorAll('table')].filter((t) => !t.querySelector('table'));
}

/* 目前顯示中的分頁內容區（jQuery UI tabs）；沒有分頁結構時用整份文件 */
function activeRoot(doc) {
  return doc.querySelector('#tabs > div[aria-hidden="false"]:not(#tabs-1)') || doc.querySelector('#tabs > div[aria-hidden="false"]') || doc;
}

/* ---------- EMR（web9）---------- */
function parseTPR(doc) {
  const t = activeRoot(doc).querySelector('#tprlist');
  if (!t) return null;
  const { headers, rows } = readTable(t);
  const iD = colIndex(headers, '日期');
  const iT = colIndex(headers, '時間');
  const iTemp = colIndex(headers, '體溫');
  if (iD < 0 || iTemp < 0) return null;
  const g = (r, name) => { const i = colIndex(headers, name); return i >= 0 ? numFrom(r[i]) : null; };
  const out = [];
  for (const r of rows) {
    const dt = parseDT(r[iD], iT >= 0 ? r[iT] : '');
    if (!dt) continue;
    out.push({ t: fmtDT(dt), T: g(r, '體溫'), SBP: g(r, '收縮壓'), DBP: g(r, '舒張壓'), HR: g(r, '心跳'), RR: g(r, '呼吸') });
  }
  out.sort((a, b) => (a.t < b.t ? -1 : a.t > b.t ? 1 : 0));
  return out;
}

function selectedText(sel) {
  if (!sel) return '';
  const o = sel.options[sel.selectedIndex];
  return o ? norm(o.text) : '';
}

function parseSpo2(doc) {
  const box = activeRoot(doc).querySelector('#vtslist');
  if (!box) return null;
  const t = [...box.querySelectorAll('table')].find((x) => /血氧濃度/.test(x.textContent));
  if (!t) return null;
  const { headers, rows } = readTable(t);
  const iT = colIndex(headers, '日期時間');
  const iS = colIndex(headers, '血氧濃度');
  const iO = colIndex(headers, '給氧量');
  const iV = colIndex(headers, '呼吸裝置');
  if (iT < 0 || iS < 0) return null;
  const out = [];
  for (const r of rows) {
    const dt = parseDT(r[iT], '');
    if (!dt) continue;
    out.push({ t: fmtDT(dt), spo2: numFrom(r[iS]), o2: iO >= 0 ? r[iO] : '', dev: iV >= 0 ? r[iV] : '' });
  }
  out.sort((a, b) => (a.t < b.t ? -1 : a.t > b.t ? 1 : 0));
  return out;
}

/* 生命徵象頁選「身高體重」：欄位 日期時間／身高／體重／BSA／BMI（值帶單位，例如 "170.5cm"、"65.2kg"），取數字 */
function parseHeightWeight(doc) {
  const box = activeRoot(doc).querySelector('#vtslist');
  if (!box) return null;
  const t = [...box.querySelectorAll('table')].find((x) => /身高/.test(x.textContent) && /體重/.test(x.textContent) && x.rows.length >= 1);
  if (!t) return null;
  const { headers, rows } = readTable(t);
  const iT = colIndex(headers, '日期時間');
  const iH = colIndex(headers, '身高');
  const iW = colIndex(headers, '體重');
  const iA = colIndex(headers, 'BSA');
  const iB = colIndex(headers, 'BMI');
  if (iH < 0 || iW < 0) return null;
  const out = [];
  for (const r of rows) {
    const dt = iT >= 0 ? parseDT(r[iT], '') : null;
    const h = numFrom(r[iH]); const w = numFrom(r[iW]);
    if (h == null && w == null) continue;
    out.push({ t: dt ? fmtDT(dt) : norm(r[iT] || ''), h, w, bsa: iA >= 0 ? numFrom(r[iA]) : null, bmi: iB >= 0 ? numFrom(r[iB]) : null });
  }
  out.sort((a, b) => (a.t < b.t ? -1 : a.t > b.t ? 1 : 0));
  return out;
}

/* 累積報告：醫院把異常值標成紅字 → 逐列讀每格是不是紅色（欄數對不上就回傳 null，視為沒有旗標） */
function isRedCell(c) {
  try {
    const cs = typeof getComputedStyle === 'function' ? getComputedStyle(c).color : '';
    const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(cs || '');
    if (m) return +m[1] > 180 && +m[2] < 90 && +m[3] < 90;
  } catch (e) { /* 沒有 getComputedStyle 就看屬性 */ }
  const st = (c.getAttribute && c.getAttribute('style')) || '';
  return /(^|[;\s])color\s*:\s*(red|#f00\b|#ff0000)/i.test(st) || !!(c.querySelector && c.querySelector('font[color="red" i],font[color="#ff0000" i]'));
}
function redRows(table) {
  let hr = [...table.rows].findIndex((tr) => [...tr.cells].some((c) => c.tagName === 'TH'));
  if (hr < 0) hr = 0;
  const out = [];
  for (const tr of [...table.rows].slice(hr + 1)) {
    const cells = [...tr.cells];
    if (!cells.some((c) => norm(c.textContent))) continue;
    if (cells.some((c) => (c.colSpan || 1) > 1 || (c.rowSpan || 1) > 1)) return null;
    out.push(cells.map(isRedCell));
  }
  return out;
}

function parseCumulative(doc) {
  const rt = activeRoot(doc);
  const t = rt.querySelector('#resdtable');
  if (!t) return null;
  const { headers, rows } = readTable(t);
  const iD = colIndex(headers, '日期');
  if (iD < 0) return null;
  const keep = headers.map((h, i) => (h && i !== colIndex(headers, '檢體') ? i : -1)).filter((i) => i >= 0);
  const cols = keep.map((i) => headers[i]);
  const out = [];
  const reds = redRows(t);
  rows.forEach((r, ri) => {
    if (r[iD] === '日期') return; // 有些頁面把標題列重複放在資料中
    const dt = parseDT(r[iD], '');
    const fl = reds && reds.length === rows.length && reds[ri].length === r.length ? reds[ri] : null;
    out.push({ t: dt ? fmtDT(dt) : r[iD], vals: keep.map((i) => r[i]), red: fl ? keep.map((i) => (fl[i] ? 1 : 0)) : null });
  });
  out.sort((a, b) => (a.t < b.t ? -1 : a.t > b.t ? 1 : 0));
  return { type: selectedText(rt.querySelector('#resdtype')), cols, rows: out };
}

function parseReportList(doc) {
  const t = activeRoot(doc).querySelector('#reslist');
  if (!t) return null;
  const { headers, rows } = readTable(t);
  const iN = colIndex(headers, '項目名稱');
  const iS = colIndex(headers, '檢體名稱');
  const iD = colIndex(headers, '報告日期');
  const iC = colIndex(headers, '類別');
  if (iN < 0 || iD < 0) return null;
  return rows
    .map((r) => {
      const dt = parseDT(r[iD], '');
      return { name: r[iN], spec: iS >= 0 ? r[iS] : '', date: dt ? fmtD(dt) : r[iD], cat: iC >= 0 ? r[iC] : '' };
    })
    .filter((x) => x.name);
}

/* ---------- rkeprd 子系統 ---------- */
function parseOrders(doc) {
  const dc = doc.querySelector('#DcTable');
  if (!dc) return null;
  let headers = [];
  const thTbl = doc.querySelector('#DcTable_TH');
  if (thTbl) headers = readTable(thTbl, { headerRow: 0 }).headers;
  // 資料表若沒有 <th>，每一列都是資料；有 <th> 才把標題列拿掉
  const body = dc.querySelector('th') ? readTable(dc) : { headers: [], rows: tableGrid(dc).filter((r) => r.some((x) => x)) };
  if (!headers.some((h) => h)) headers = body.headers;
  const rows = body.rows;
  const idx = (n) => colIndex(headers, n);
  const iN = idx('名稱');
  if (iN < 0) return null;
  const exams = rows
    .filter((r) => r.length >= 5 && r[iN] && r[iN] !== '名稱')
    .map((r) => ({
      name: r[iN],
      spec: idx('檢體') >= 0 ? r[idx('檢體')] : '',
      urgency: idx('緊急度') >= 0 ? r[idx('緊急度')] : '',
      qty: idx('數量') >= 0 ? r[idx('數量')] : '',
      date: idx('預檢日期') >= 0 ? r[idx('預檢日期')] : '',
      time: idx('時間') >= 0 ? r[idx('時間')] : '',
      status: idx('狀態') >= 0 ? r[idx('狀態')] : '',
    }));
  const trt = [];
  const tt = doc.querySelector('#DcTrtTable');
  if (tt) {
    const r2 = readTable(tt);
    const h2 = r2.headers.length ? r2.headers : ['', '名稱', '生效日期', '生效時間', '醫囑狀態'];
    const j = (n) => colIndex(h2, n);
    for (const r of r2.rows) {
      if (!r[j('名稱')] || r[j('名稱')] === '名稱') continue;
      trt.push({ name: r[j('名稱')], date: j('生效日期') >= 0 ? r[j('生效日期')] : '', time: j('生效時間') >= 0 ? r[j('生效時間')] : '', status: j('醫囑狀態') >= 0 ? r[j('醫囑狀態')] : '' });
    }
  }
  return { exams, trt };
}

function dumpTableRows(t) {
  const { rows } = readTable(t);
  return rows.map((r) => r.filter((x) => x).join(' | ')).filter((x) => x);
}

/* 過敏欄位：「無」「無過敏」「NKDA」「無資料」這類「沒有資訊」的列不算，全部都是這類就回傳空陣列（卡片與資料包就不顯示過敏） */
const NO_ALLERGY = /^(?:無|沒有|無過敏|無已知(?:藥物|食物)?過敏(?:史)?|無資料|查無資料|無紀錄|未知|不詳|尚無|未填|none|nil|nka|nkda|nkfa|na|n\/a|noallerg(?:y|ies)|noknown(?:drug)?allerg(?:y|ies)|-+|0)$/i;
/* 「一般藥物過敏」「食物過敏紀錄」這類欄位標籤本身不算內容：只有標籤（或標籤＋「無」）的列略過；標籤後面有實際內容（如某種食物）就照常顯示，標籤縮成「食物過敏」 */
const ALLERGY_LABEL = /^(?:一般)?(?:藥物|其他|特殊)?過敏(?:紀錄|記錄|史|原|資料|項目)?$/;
const FOOD_LABEL = /^食物過敏(?:紀錄|記錄|史|原|資料|項目)?$/;
function realAllergies(list) {
  const nz = (p) => String(p).replace(/[\s,，、。.;；:：()（）]+/g, '');
  const out = [];
  for (const x of list || []) {
    const parts = [];
    for (const p0 of String(x || '').split('|')) {
      const p = p0.trim(); if (!p) continue;
      if (ALLERGY_LABEL.test(nz(p))) continue;
      parts.push(FOOD_LABEL.test(nz(p)) ? '食物過敏' : p);
    }
    while (parts.length && (parts[parts.length - 1] === '食物過敏' || NO_ALLERGY.test(nz(parts[parts.length - 1])))) parts.pop(); // 尾端只剩標籤或「無」
    if (!parts.length || parts.every((p) => p === '食物過敏' || NO_ALLERGY.test(nz(p)))) continue;
    out.push(parts.join(' | '));
  }
  return out;
}

function parseTreatments(doc) {
  const t = doc.querySelector('#createListTable');
  if (!t) return null;
  const { headers, rows } = readTable(t);
  const j = (n) => colIndex(headers, n);
  const iN = j('處置名稱');
  if (iN < 0) return null;
  // 資料列的原始 <tr>（和 readTable 的列一一對應）：名稱取 .TRNAME（不含「說明」連結與內部流水號），內容註記取 .contentHTMLDes 並把 <br>/<hr> 當成分隔（原本整格 textContent 會把多行黏在一起，還混進隱藏的「...」）
  const allTr = [...t.rows];
  let hIdx = allTr.findIndex((tr) => [...tr.cells].some((c) => c.tagName === 'TH'));
  if (hIdx < 0) hIdx = 0;
  const dataTr = allTr.slice(hIdx + 1).filter((tr) => [...tr.cells].some((c) => norm(c.textContent)));
  const iNote = j('內容註記');
  const noteOf = (tr, fallback) => {
    const td = iNote >= 0 ? tr && tr.cells[iNote] : null;
    const p = td && td.querySelector('.contentHTMLDes');
    if (!p) return String(fallback || '').replace(/\s*\.\.\.$/, '');
    return blockText(p).split('\n').map((l) => l.trim()).filter(Boolean).join('；');
  };
  const nameOf = (tr, fallback) => {
    const sp = tr && tr.cells[iN] && tr.cells[iN].querySelector('.TRNAME');
    const s = sp ? norm(sp.textContent) : String(fallback || '');
    return s.replace(/\s*\b[A-Z]{1,3}\d{16,}\b/g, '').replace(/\s*說明\s*$/, '').trim(); // 去掉 HIS 內部流水號（GL000…）與結尾的「說明」連結字樣
  };
  const items = rows
    .map((r, k) => ({ r, tr: dataTr[k] }))
    .filter(({ r }) => r[iN] && r[iN] !== '處置名稱')
    .filter(({ r, tr }) => !/^\s*on\s+(?:vs\s+)?service\b/i.test(nameOf(tr, r[iN]))) // 「on service」「on vs service」是值班／主治告知，不是處置，不抓
    .map(({ r, tr }) => ({
      date: j('生效/建立日期') >= 0 ? r[j('生效/建立日期')].replace(/(\d{4}-\d{2}-\d{2})(\d{2}:\d{2}:\d{2})/, '$1 $2') : '',
      name: nameOf(tr, r[iN]),
      alias: j('別名') >= 0 ? r[j('別名')] : '',
      note: noteOf(tr, iNote >= 0 ? r[iNote] : ''),
      freq: j('頻次') >= 0 ? r[j('頻次')] : '',
      status: j('狀態') >= 0 ? (/^請選擇/.test(r[j('狀態')]) ? '進行中' : r[j('狀態')]) : '',
    }));
  const leaf = leafTables(doc);
  const byTh = (re) => leaf.find((x) => [...x.querySelectorAll('th')].some((h) => re.test(h.textContent)));
  const dx = byTh(/住院主診斷\s*IC/);
  const al = byTh(/一般藥物過敏/);
  return { items, diagnoses: dx ? dumpTableRows(dx) : [], allergies: al ? dumpTableRows(al) : [] };
}

/* 取欄位的「使用者看到的值」：有輸入框就用輸入框的 value（劑量、天數、開始日期都放在輸入框裡），否則用文字 */
function cellInputs(c) {
  return [...c.querySelectorAll('input,select,textarea')].filter((x) => !['hidden', 'button', 'checkbox', 'radio', 'submit'].includes(x.type)).map((x) => norm(x.value)).filter(Boolean);
}
function dedupeName(s) {
  s = norm(s);
  const pk = s.replace(/\s*\(\d+s\/.*$/, '').trim(); // 包裝規格「(50s/BT…」之後通常是接著重複的商品名
  if (pk && pk !== s && pk.length >= 6) return pk;
  // 「學名 + 商品名」常直接黏在一起：在第一個劑量單位（mg、ml、g、iu…）後面接英文字母的位置切開，只留學名
  const m = /^(.+?\d\s?(?:mg|mcg|ug|g|ml|iu|%)(?:\/\w+)?)(?=[A-Za-z])/i.exec(s);
  if (m) return m[1].trim();
  const k = s.slice(0, 10);
  const i = k.length >= 8 ? s.indexOf(k, 5) : -1;
  return i > 0 ? s.slice(0, i).trim() : s; // 同一串重複兩次
}

function parseActiveMeds(doc) {
  const t = doc.querySelector('#usingDrugCSTPtable');
  if (!t) return null;
  // 標題列常把後面的檢驗欄位也算進來（上百格），只取最前面的藥品欄位，且逐列直接讀原本的 <tr>，不經過展開，避免列對錯位
  const hs = [...t.querySelectorAll('th')].map((h) => norm(h.textContent));
  const ix = (n) => hs.indexOf(n);
  const iN = ix('商品藥名');
  if (iN < 0) return null;
  const iDate = ix('開始日期');
  const iDays = ix('天數');
  const iDose = ix('劑量');
  const iUnit = ix('單位');
  const iRoute = ix('途徑');
  const iFreq = ix('頻次');
  const iNote = ix('註');
  const need = Math.max(iN, iDate, iDays, iDose, iUnit, iRoute, iFreq) + 1;
  const txt = (c) => (c ? norm(c.textContent) : '');
  const val = (c) => { const v = c ? cellInputs(c) : []; return v.length ? v[0] : ''; };
  // 藥名格裡除了藥名還有「肝／腎」等標記與隱藏文字，有標示藥名的 span 就只取那兩段
  const drugName = (c) => { const a = c && c.querySelector('.drugNameSpan'); const b = c && c.querySelector('.drugNameSpanPName'); return a ? norm(a.textContent + (b ? b.textContent : '')) : txt(c); };
  const out = [];
  for (const tr of t.rows) {
    // 只略過真正的標題列（本身的格子是 <th>）；有「肝／腎」標記的藥，格子裡會多一個內嵌表格含 <th>，不能用 querySelector 判斷
    if ([...tr.cells].some((c) => c.tagName === 'TH') || tr.cells.length < need) continue;
    const name = drugName(tr.cells[iN]);
    if (!name || name === '商品藥名' || name === '無資料') continue;
    out.push({
      name: dedupeName(name),
      dose: [val(tr.cells[iDose]) || txt(tr.cells[iDose]), txt(tr.cells[iUnit])].filter(Boolean).join(' '),
      route: txt(tr.cells[iRoute]),
      freq: txt(tr.cells[iFreq]),
      start: val(tr.cells[iDate]), // 畫面上顯示的文字是另一個日期，真正的開始日在輸入框裡
      days: val(tr.cells[iDays]).replace(/^0+(?=\d)/, ''),
      note: iNote >= 0 && tr.cells[iNote] ? cellInputs(tr.cells[iNote]).join(' ').slice(0, 60) : '',
    });
  }
  return out;
}

/* 手術紀錄內文 → 只留需要的欄位。
   欄位格式是「標籤：內容」，空值常寫成 []、() 這類；手術發現暨程序（Operative findings／procedures）整段保留。
   回傳 { pre, post, anes, names:[], icd:[], joint:[], findings } */
/* 手術名稱欄常是「1.代碼 名稱2.代碼 名稱3.」這種串在一起的編號 → 拆開、去掉空編號 */
function cleanOpName(n) {
  return String(n || '').replace(/(\S)(\d)\.(?=[A-Z(])/g, '$1；$2.').replace(/\s*\d\.\s*$/, '').replace(/^\s*1\.(?=[A-Z(])/, '').replace(/；\d\./g, '；').trim();
}
const isEmptyVal = (v) => { v = String(v == null ? '' : v).trim(); return !v || /^[\[\(（【]\s*[\]\)）】]$/.test(v) || /^[-—–]+$/.test(v); };
function parseSurgeryDetail(t) {
  t = String(t || '');
  const i = t.indexOf('[手術記錄內容]');
  if (i >= 0) t = t.slice(i + '[手術記錄內容]'.length);
  const lines = t.split('\n').map((l) => l.trim()).filter(Boolean);
  const k = lines.findIndex((l) => /^手術發現暨程序/.test(l));
  const head = k >= 0 ? lines.slice(0, k) : lines;
  const body = k >= 0 ? lines.slice(k + 1) : [];
  const out = { pre: '', post: '', anes: '', names: [], icd: [], joint: [], findings: '' };
  for (const l of head) {
    const m = /^([^：:]{1,30})[：:]\s*(.*)$/.exec(l);
    if (!m) continue;
    const key = m[1].trim();
    const v = m[2].trim();
    if (isEmptyVal(v)) continue;
    if (key === '術前診斷') out.pre = v;
    else if (key === '術後診斷') out.post = v;
    else if (/^麻醉方[式法]/.test(key)) out.anes = v.replace(/\d\.\s*-{2,}/g, '').replace(/\s+/g, ' ').trim();
    else if (/^手術名稱/.test(key)) out.names.push(v);
    else if (/^ICD10/i.test(key)) out.icd.push(v);
    else if (/^人工關節手術/.test(key)) out.joint.push(key.replace(/^人工關節手術\(?|\)$/g, '') + '：' + v);
  }
  out.findings = body.join('\n').trim();
  return out;
}

function parseNoteList(doc) {
  const list = doc.querySelector('table#list');
  if (!list) return null;
  const ht = leafTables(doc).find((x) => [...x.querySelectorAll('th')].some((h) => /日期/.test(h.textContent)) && [...x.querySelectorAll('th')].some((h) => /病房/.test(h.textContent)));
  const hs = ht ? readTable(ht, { headerRow: 0 }).headers : ['', '日期', '時間', '病房', '類', '簽'];
  const j = (n, d) => { const i = colIndex(hs, n); return i >= 0 ? i : d; };
  const iD = j('日期', 1);
  const iT = j('時間', 2);
  const iW = j('病房', 3);
  const iC = j('類', 4);
  const iS = j('簽', 5);
  return [...list.rows]
    .map((tr) => [...tr.cells].map((c) => norm(c.textContent)))
    .filter((r) => r[iD] && /\d/.test(r[iD]))
    .map((r) => ({ date: r[iD], time: r[iT] || '', ward: r[iW] || '', type: r[iC] || '', signed: r[iS] || '' }));
}

/* 病程紀錄內文：病程頁的 #viewhistorydata 一次列出清單裡每一篇（每篇＝一列日期時間（後面接病房床號、類別、醫師、簽核）＋ 病情描述/主觀/客觀/診斷/治療計畫 各一個標題列＋一個 <pre> 內文列）。
   醫師姓名與工號所在的日期列只取日期時間；內文保留原本的換行。回傳 [{dt,date,time,sec:{標題:文字}}]（頁面順序） */
const NOTE_DT = /^(\d{4}[-\/]\d\d[-\/]\d\d)[\s\u00a0]+(\d\d:\d\d)(?::\d\d)?/;
const NOTE_HEAD = /^(.{1,12}?)\s*\(([A-Za-z]+)\)\s*:?\s*$/;
function parseNoteBodies(doc) {
  const root = doc.querySelector('#viewhistorydata');
  if (!root) return [];
  const out = [];
  let cur = null;
  let head = '';
  for (const tr of root.querySelectorAll('tr')) {
    if (tr.cells.length !== 1) continue;
    const td = tr.cells[0];
    if (td.querySelector('table')) continue;
    const pre = td.querySelector('pre');
    const raw = (pre ? pre.textContent : td.textContent).replace(/\u00a0/g, ' ');
    const one = raw.replace(/\s+/g, ' ').trim();
    const dt = !pre && NOTE_DT.exec(one);
    if (dt) { cur = { dt: dt[1].replace(/-/g, '/') + ' ' + dt[2], date: dt[1].replace(/-/g, '/'), time: dt[2], sec: {} }; out.push(cur); head = ''; continue; }
    if (!cur) continue;
    const hm = !pre && NOTE_HEAD.exec(one);
    if (hm) { head = hm[1].trim(); continue; }
    const text = raw.replace(/[ \t]+$/gm, '').replace(/^\n+|\s+$/g, '');
    if (!text || !head) continue;
    cur.sec[head] = cur.sec[head] ? cur.sec[head] + '\n' + text : text;
  }
  return out.filter((n) => Object.keys(n.sec).length);
}

/* 病人清單頁（action=findPatient）：「所屬病人」（登入醫師自己的病人，頁面載入後才填入）與「查詢結果」。
   不靠連結：每列找「床號格」(A193-39) 和「病歷號格」(6～9 位數字)，只取這兩個，不取姓名。
   回傳 [{bed, alias, histno, src:'own'|'query'}]（同一來源內同病歷號只留一筆，依床號排序） */
function parsePatientList(doc) {
  const out = [];
  const seen = new Set();
  for (const tr of doc.querySelectorAll('tr')) {
    if (tr.querySelector('tr')) continue;
    const cells = [...tr.cells].map((c) => norm(c.textContent));
    if (cells.length < 3 || cells.length > 12) continue;
    // 新病人的格子會多一個標記，例如「(N) 31179870」「(N) A091- 28」；標記一律忽略，只取床號與病歷號
    const MK = '(?:[(（]\\s*[A-Za-z]{1,3}\\s*[)）]\\s*)?';
    const bedRe = new RegExp('^' + MK + '([A-Z]{1,4}\\d{0,4})\\s*-\\s*(\\d{1,3})\\s*' + '(?:[(（]\\s*[A-Za-z]{1,3}\\s*[)）])?$');
    const mrnRe = new RegExp('^' + MK + '(\\d{6,9})$');
    const bi = cells.findIndex((x) => bedRe.test(x));
    const hi = cells.findIndex((x) => mrnRe.test(x));
    if (bi < 0 || hi < 0) continue;
    const bm = bedRe.exec(cells[bi]);
    const mrn = mrnRe.exec(cells[hi])[1];
    const fs = tr.closest('fieldset');
    const lg = fs && fs.querySelector('legend') ? norm(fs.querySelector('legend').textContent) : '';
    const src = /所屬病人/.test(lg) ? 'own' : 'query';
    const key = src + mrn;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ bed: `${bm[1]}-${bm[2]}`, alias: `${bm[1]}-${bm[2]}`, histno: mrn, src });
  }
  return out.sort((x, y) => (x.bed < y.bed ? -1 : x.bed > y.bed ? 1 : 0));
}

/* 本次住院的入院時間：首頁就診紀錄 #pvlist（欄位：就診日期｜就診類別｜就診科別）最新一列「住院」，日期格式 YYYYMMDD HHMM～ …；
   目前住院中的那列標「住院中」，沒有就取第一列住院。回傳 'YYYY/MM/DD HH:MM' 或 null */
function parseAdmitStart(doc) {
  const t = doc.querySelector('#pvlist');
  if (!t) return null;
  const rows = [...t.rows].map((tr) => [...tr.cells].map((c) => norm(c.textContent))).filter((r) => r[1] === '住院');
  const r = rows.find((x) => /住院中/.test(x[0])) || rows[0];
  const m = r && /^(\d{4})(\d{2})(\d{2})\s+(\d{2})(\d{2})/.exec(r[0]);
  return m ? `${m[1]}/${m[2]}/${m[3]} ${m[4]}:${m[5]}` : null;
}

/* 本次住院的科別（首頁就診紀錄 #pvlist 第三欄，和 parseAdmitStart 選同一列）：「TS」→ TS；「胸腔外科(TS)」→ TS；沒有就 null */
/* 頁面最上面綠色橫幅（ul.jd_menu 第一個 li）：「姓名 病歷號 52歲(生日) 女 A081- 28(住院中) GYN」。只取年齡、科別代碼、狀態；姓名／病歷號／生日一律不讀 */
function parseBanner(doc) {
  const cands = [...doc.querySelectorAll('ul.jd_menu li, li')];
  const li = cands.find((l) => /\d{1,3}\s*(歲|個月|月|週|天)\s*[(（]\d/.test(l.textContent) && l.textContent.length < 300);
  if (!li) return { age: '', dept: '', status: '' };
  const t = li.textContent.replace(/\s+/g, ' ');
  const a = /(\d{1,3})\s*(歲|個月|月|週|天)\s*[(（]\d/.exec(t);
  const b = /[A-Za-z]\d{2,4}\s*-\s*\d+\s*[(（]([^)）]*)[)）]\s*([A-Za-z0-9]{1,8})?/.exec(t);
  return { age: a ? a[1] + a[2] : '', dept: b && b[2] ? b[2] : '', status: b ? b[1] : '' };
}

function parseAdmitDept(doc) {
  const t = doc.querySelector('#pvlist');
  if (!t) return null;
  const rows = [...t.rows].map((tr) => [...tr.cells].map((c) => norm(c.textContent))).filter((r) => r[1] === '住院');
  const r = rows.find((x) => /住院中/.test(x[0])) || rows[0];
  const c = r && r[2];
  if (!c) return null;
  const m = /\(([A-Za-z0-9]{1,8})\)\s*$/.exec(c);
  return (m ? m[1] : c.split(/[\s\/]/)[0]).slice(0, 8) || null;
}

/* 首頁（#tabs-1）的「[住院註記提示]」方框：一行一條（1. 2. 3. …，行與行用 <br> 隔開）。回傳文字或 null */
function parseAdmitHint(doc) {
  const lg = [...doc.querySelectorAll('legend')].find((l) => /住院註記提示/.test(l.textContent));
  const fs = lg && lg.closest('fieldset');
  if (!fs) return null;
  const lines = blockText(fs).split('\n').map((l) => l.trim()).filter((l) => l && !/^\[?住院註記提示\]?$/.test(l));
  return lines.length ? lines.join('\n') : '';
}

/* ---------- NIS 紀錄整合查詢：以週為單位的橫向表 ---------- */
function parseNisGrid(doc) {
  const dateRe = /^\d{4}\/\d{2}\/\d{2}$/;
  const dates = [];
  const items = [];
  for (const t of leafTables(doc)) {
    const grid = tableGrid(t);
    const hr = grid.findIndex((row) => row.includes('住院日期') && row.filter((c) => dateRe.test(c)).length >= 1);
    if (hr < 0) continue;
    const head = grid[hr];
    const dateCols = head.map((c, i) => (dateRe.test(c) ? i : -1)).filter((i) => i >= 0);
    const k = dateCols[0];
    if (!dates.length) dateCols.forEach((i) => dates.push(head[i]));
    for (const row of grid.slice(hr + 1)) {
      let cat = k >= 2 ? row[0] : '';
      const item = row[k - 1] || '';
      if (cat === item) cat = '';
      const values = dateCols.map((i) => row[i] || '');
      if (!item || !values.some((v) => v)) continue;
      items.push({ cat, item, values });
    }
  }
  if (!dates.length) return null;
  return { dates, items };
}

function mergeNis(existing, scraped) {
  const out = existing && existing.days ? existing : { days: {}, order: [] };
  for (const it of scraped.items) {
    const key = it.cat ? it.cat + '／' + it.item : it.item;
    if (!out.order.includes(key)) out.order.push(key);
    scraped.dates.forEach((d, i) => {
      if (!out.days[d]) out.days[d] = {};
      if (it.values[i] !== '' || out.days[d][key] === undefined) out.days[d][key] = it.values[i];
    });
  }
  return out;
}

/* ---------- 出院病摘／門診紀錄／急診紀錄（各取最近一篇） ----------
 * 三者都是「清單＋明細區」：出院病摘 #disdetail（一整塊 <pre>，欄位標題獨立一行、結尾冒號）、
 * 門診 #opddetail（SOAP 表格＋用藥記錄表＋門診醫囑表）、急診 #erndetail（「中文(ENGLISH):」標題）。
 * 姓名、病歷號、地址、醫院代碼、主治／住院醫師等表頭欄位一律不取。 */
const DC_HEAD = /^(轉床記錄|轉科記錄|入院診斷|出院診斷|主訴|病史|特殊病史|過去病史|個人習慣及過敏史|家族病史|體檢發現|住院治療經過|合併症|血液常規檢查|生化血液檢查|細菌培養檢查|放射線報告|出院指示|出院帶回藥)\s*[：:]\s*$/;
const DC_KEEP = ['入院診斷', '出院診斷', '主訴', '病史', '特殊病史', '過去病史', '個人習慣及過敏史', '家族病史', '住院治療經過', '合併症', '放射線報告', '出院指示', '出院帶回藥'];
const DC_PROSE = new Set(['病史', '住院治療經過', '合併症', '放射線報告', '出院指示']); // 這些段落是 HIS 在固定欄寬硬換行的敘述文字
const DC_SHOW = ['出院診斷', '主訴', '病史', '過去病史', '住院治療經過']; // 資料包／卡片只顯示這幾段；其餘欄位仍會解析並存起來，之後要讀全部時直接用
const DC_SEC_MAX = 8000; // 解析不在這裡截斷（太長才截）；顯示時各處再自行決定長度

/* 依標題行切段：回傳 [{h, lines}]（標題之前的行歸在 h=''） */
function splitByHeads(lines, headFn) {
  const out = [{ h: '', lines: [] }];
  for (const l of lines) {
    const h = headFn(l);
    if (h) out.push({ h, lines: [] });
    else out[out.length - 1].lines.push(l);
  }
  return out;
}
const dateIn = (s) => { const m = /(\d{4})[\/-]?(\d{2})[\/-]?(\d{2})/.exec(String(s || '')); return m ? `${m[1]}/${m[2]}/${m[3]}` : ''; };

/* 字串裡所有合法的日期（yyyy/mm/dd，容許 -、/ 或不分隔），依出現順序 */
function datesIn(s) {
  const out = [];
  const re = /(?<!\d)((?:19|20)\d{2})[\/-]?(0[1-9]|1[0-2])[\/-]?(0[1-9]|[12]\d|3[01])(?!\d)/g;
  let m;
  while ((m = re.exec(String(s || '')))) out.push(`${m[1]}/${m[2]}/${m[3]}`);
  return out;
}

/* 清單列「住/離院科別」欄像「TS/TS」（住院科別/出院科別）：兩邊相同只留一個 */
function dcDept(cell) {
  const parts = norm(cell).split(/\s*\/\s*/).filter(Boolean);
  return [...new Set(parts)].join('/');
}

function parseDischarge(rawText) {
  const raw = String(rawText || '').split('\n');
  const head = raw.slice(0, 40).join('\n');
  const W = Math.max(0, ...raw.map((l) => l.replace(/\s+$/, '').length)); // 整塊文字的折行欄寬
  const out = { admit: dateIn((/入院日期\D*([\d\/-]+)/.exec(head) || [])[1]), discharge: dateIn((/出院日期\D*([\d\/-]+)/.exec(head) || [])[1]), days: ((/住院天數\D*(\d+)/.exec(head) || [])[1]) || '', dept: '', sec: {} };
  const parts = splitByHeads(raw, (l) => { const m = DC_HEAD.exec(l.trim()); return m ? m[1] : ''; });
  for (const p of parts) {
    if (!DC_KEEP.includes(p.h)) continue;
    const lines = p.lines.filter((l) => !/^\s*主治醫師/.test(l) && !/^\s*-{4,}.*-{4,}\s*$/.test(l)); // 文末簽名、「----檢查記錄----」分隔線
    const t = (DC_PROSE.has(p.h) ? reflowPre(lines.join('\n'), null, W) : unwrapLines(lines, W).join('\n')).trim();
    if (t) out.sec[p.h] = t.slice(0, DC_SEC_MAX);
  }
  return out;
}

/* ---------- 住院病摘（入院時寫的 ADMISSION NOTE，一次入院一篇） ----------
 * 和出院病摘一樣是一整塊 <pre>（固定欄寬硬折行）：標題行像「主訴 (CHIEF COMPLAINT)」。
 * 只取「入院日期、住院科別」兩個表頭欄位（不取姓名、病歷號、生日），與主訴／現在疾病／過去病史／臆斷四段。
 * 臆斷通常整段重抄過去病史：逐行（忽略空白與大小寫）和過去病史比對，重複的行刪掉，只留新增的問題。 */
const AD_HEAD = /^(基本資料|主訴|現在疾病|過去病史|個人習慣及過敏史|病歷首頁註記|家族病史|精神病史|社會及工作史|REVIEW OF SYSTEM|理學檢查|MENTAL AND NUTRITIONAL CONDITIONS|影像及實驗室診斷|臆斷|計劃與目標)\s*(?:[(（][^)）]*[)）])?\s*[：:]?\s*$/;
const AD_KEEP = ['主訴', '現在疾病', '過去病史', '臆斷'];
const AD_MAX = { 主訴: 600, 現在疾病: 6000, 過去病史: 4000, 臆斷: 3000 };
const noWs = (s) => String(s || '').replace(/\s+/g, '').toLowerCase();
/* 刪掉 lines 中「內容已經出現在 refLines 裡」的行；回傳剩下的行。W＝折行欄寬：被刪掉的長行接在後面的短尾巴（硬折行的下半截）一起刪 */
function dropRepeated(lines, refLines, W) {
  const ref = refLines.map(noWs).filter(Boolean);
  const refAll = ref.join('');
  const refSet = new Set(ref);
  const out = [];
  let prevDropped = false;
  let prevFull = false;
  for (const l of lines) {
    const t = noWs(l);
    if (!t) { out.push(l); prevDropped = false; prevFull = false; continue; }
    const drop = t.length >= 8 ? refAll.includes(t) : (prevDropped && prevFull) || refSet.has(t);
    if (!drop) out.push(l);
    prevDropped = drop;
    prevFull = W >= 40 && l.replace(/\s+$/, '').length >= W - 4;
  }
  return out;
}
/* 把「硬折行」接回去、保留段落（空行）與條列。接法：上一行寫滿（≥ 欄寬 − 4）且下一行不是條列起頭才接；
 * 接的時候要不要補空白？HIS 剛好在單字中間切斷時不能補（deterior|ated），剛好切在空白上時空白會被吃掉、要補（were|titrated）。
 * 兩種寬度一樣、分不出來，所以用「上一行最後一個字是不是常見的完整單字」判斷。 */
const AD_FUNC = new Set('a an the of to in on at by for with was were is are be been and or but as from after before due no not he she his her had has have that this then up out over since under via per who which when while also later still again only off into until during without within patient noted found showed shows revealed under status post history under denied reported complained received started given given given done and than so if it its their there these those other another both each any all more most less well'.split(' '));
const AD_ITEM = /^(?:[#@*•>＞+]|-\s|\d{1,2}[.)、]\s|\[|\([A-Za-z]\)\s)/;
const isCjk = (c) => /[\u3000-\u9fff\uff00-\uffef]/.test(c || '');
function unwrapAd(lines, W) {
  const len = (x) => x.replace(/\s+$/, '').length;
  const out = [];
  let prev = null; // 上一個非空行（原樣）
  let blank = false;
  for (const l of lines) {
    const t = l.trim();
    if (!t) { if (out.length) blank = true; prev = null; continue; }
    if (blank && out.length) out.push('');
    blank = false;
    if (out.length && out[out.length - 1] !== '' && prev !== null && W >= 40 && len(prev) >= W - 4 && !AD_ITEM.test(t)) {
      const a = out[out.length - 1];
      const lastCh = a.slice(-1);
      const firstCh = t.slice(0, 1);
      let sep = ' ';
      if (isCjk(lastCh) || isCjk(firstCh)) sep = '';
      else if (/[0-9]$/.test(a) && /^[0-9]/.test(t) && len(prev) >= W - 4) sep = ''; // 數字／日期被切成兩半（0|4/07）：欄寬算法不一，不要求剛好寫滿
      else if (/[A-Za-z0-9]$/.test(a) && /^[A-Za-z0-9]/.test(t) && len(prev) >= W - 1 && !/\s$/.test(prev)) {
        const lastWord = (/([A-Za-z]+)$/.exec(a) || [])[1];
        sep = lastWord && AD_FUNC.has(lastWord.toLowerCase()) ? ' ' : '';
      }
      out[out.length - 1] = a + sep + t;
    } else out.push(t);
    prev = l;
  }
  return out.join('\n');
}
function parseAdmission(rawText) {
  const raw = String(rawText || '').replace(/\r/g, '').split('\n');
  const head = raw.slice(0, 14).join('\n');
  // 折行欄寬：取「≥60 字的行」裡最常出現的長度（整塊文字最長的一行可能是表頭或簽名列，不能直接取最大值）
  const cnt = {};
  for (const l of raw) { const n = l.replace(/\s+$/, '').length; if (n >= 60) cnt[n] = (cnt[n] || 0) + 1; }
  const W = Number((Object.entries(cnt).sort((a, b) => b[1] - a[1] || b[0] - a[0])[0] || [0])[0]);
  const out = { admit: dateIn((/住院日期\D*([\d\/-]+)/.exec(head) || [])[1]), dept: ((/住院科別\s*[：:]\s*([A-Za-z0-9()（）]{1,10})/.exec(head) || [])[1]) || '', sec: {}, impSame: false };
  const parts = splitByHeads(raw, (l) => { const m = AD_HEAD.exec(l.trim()); return m ? m[1] : ''; });
  const lines = {};
  for (const p of parts) {
    if (!AD_KEEP.includes(p.h)) continue;
    lines[p.h] = p.lines.filter((l) => !/^\s*主治醫師/.test(l));
  }
  let imp = lines['臆斷'];
  if (imp && lines['過去病史']) {
    imp = dropRepeated(imp, lines['過去病史'], W);
    if (!imp.some((l) => l.trim())) out.impSame = true;
  }
  if (imp) lines['臆斷'] = imp;
  for (const k of AD_KEEP) {
    if (!lines[k]) continue;
    const t = unwrapAd(lines[k], W).trim();
    if (t) out.sec[k] = t.slice(0, AD_MAX[k]);
  }
  return out;
}

/* 門診 S 欄尾巴固定附一段 TOCC 問診模板（【TOCC問診資料】…症狀／旅遊史／職業史／接觸史／群聚史／VPN批次查詢…【TOCC End】），沒有臨床資訊，整段去掉 */
function stripTocc(lines) {
  const out = [];
  let skip = false;
  for (const l of lines) {
    if (/^【TOCC問診資料】/.test(l)) { skip = true; continue; }
    if (skip) {
      if (/^【TOCC\s*E/i.test(l)) { skip = false; continue; }
      if (/^(症狀|旅遊史|職業史|接觸史|群聚史|VPN批次查詢|【TOCC)/.test(l)) continue;
      skip = false;
    }
    out.push(l);
  }
  return out;
}
/* 民國日期時間「1151210 1645」→「2026/12/10 16:45」 */
const rocDT = (s) => { const m = /(\d{3})(\d{2})(\d{2})(?:\s*(\d{2})(\d{2}))?/.exec(String(s || '')); return m ? `${+m[1] + 1911}/${m[2]}/${m[3]}${m[4] ? ` ${m[4]}:${m[5]}` : ''}` : ''; };

/* 門診明細：box = #opddetail。list 資料（科別、診斷碼）由清單列提供 */
function parseOpdDetail(box) {
  const fss = [...box.querySelectorAll('fieldset')];
  const lg = (f) => norm((f.querySelector('legend') || {}).textContent);
  const out = { date: '', vit: '', soap: {}, meds: [], orders: [] };
  const soapF = fss.find((f) => /SOAP/i.test(lg(f)));
  if (soapF) {
    out.date = (/(\d{4}-\d{2}-\d{2})/.exec(lg(soapF)) || [])[1] || '';
    const lines = blockText(soapF).split('\n').map((l) => l.trim()).filter(Boolean).filter((l) => !/^\[.*SOAP\]$/i.test(l));
    const parts = splitByHeads(lines, (l) => { const m = /^([SOAP])\s*[:：]\s*(主觀資料|客觀資料|診斷|治療計畫)\s*$/.exec(l); return m ? m[1] : ''; });
    out.vit = parts[0].lines.join(' ').slice(0, 300);
    // S/O/P 是 HIS <pre> 在固定欄寬（約 66–68 字）硬折行：幾乎寫滿的行接到下一行，其餘換行保留
    const W = Math.max(0, ...parts.slice(1).map((p) => Math.max(0, ...p.lines.map((l) => l.length))));
    for (const p of parts.slice(1)) {
      const body = unwrapLines(stripTocc(p.lines), W, Math.max(4, Math.round(W * 0.1)), true).join('\n').trim();
      if (body) out.soap[p.h] = body.slice(0, 4000);
    }
  }
  const tableOf = (re) => { const f = fss.find((x) => re.test(lg(x))); const t = f && f.querySelector('table'); return t ? readTable(t) : null; };
  const med = tableOf(/用藥記錄/);
  if (med) {
    const g = (r, n) => { const i = colIndex(med.headers, n); return i >= 0 ? norm(r[i] || '') : ''; };
    out.meds = med.rows.map((r) => ({ name: g(r, '藥名'), dose: (g(r, '劑量') + ' ' + g(r, '單位')).trim(), route: g(r, '途徑'), days: g(r, '天數'), freq: g(r, '頻次'), start: g(r, '開始日期') })).filter((m) => m.name).slice(0, 30);
  }
  const ord = tableOf(/門診醫囑/);
  if (ord) {
    const i = colIndex(ord.headers, '檢驗名稱');
    if (i >= 0) out.orders = ord.rows.map((r) => norm(r[i] || '')).filter(Boolean).slice(0, 30);
  }
  return out;
}
/* 清單列「科別」欄像「123(家醫科－上午 )」：只留括號內的科別名稱 */
function opdDept(cell) {
  const m = /\(([^()]*)\)\s*$/.exec(norm(cell));
  return m ? m[1].replace(/[－-]\s*(上午|下午|夜間)?\s*$/, '').trim() : '';
}

/* 近一年門診各科看診次數：rowsCells＝清單每列的儲存格文字（0 日期、3 科別）。回傳 [{dept, n, last}]（次數多、最近的在前） */
function opdHistory(rowsCells, now, days) {
  const lim = (now || new Date()).getTime() - (days || 365) * 86400000;
  const m = {};
  for (const c of rowsCells) {
    const d = dateIn(c[0]);
    if (!d) continue;
    const t = new Date(d.replace(/\//g, '-') + 'T00:00:00').getTime();
    if (!(t >= lim)) continue;
    const dept = opdDept(c[3] || '') || '未註明科別';
    const e = m[dept] || (m[dept] = { dept, n: 0, last: '' });
    e.n++;
    if (d > e.last) e.last = d;
  }
  return Object.values(m).sort((a, b) => b.n - a.n || (a.last < b.last ? 1 : -1));
}

/* 急診明細：box = #erndetail；標題長得像「主訴(CHIEF COMPLIANT):」 */
const ER_HEAD = /^(.{1,24}?)\s*\(([A-Za-z][A-Za-z .,&\/-]*)\)\s*:\s*$/;
const ER_KEEP = ['主訴', '現在疾病', '過去病史', '生命徵象', '現況', '初步診斷'];
function parseErDetail(box) {
  const lines = blockText(box).split('\n').map((l) => l.trim()).filter(Boolean);
  const out = { when: '', sec: {}, exam: '' };
  const w = lines.map((l) => /建置日期時間\s*[:：]?\s*([\d\/: -]+)/.exec(l)).find(Boolean);
  if (w) out.when = rocDT(w[1]) || norm(w[1]).slice(0, 20);
  const parts = splitByHeads(lines, (l) => { const m = ER_HEAD.exec(l); return m ? m[1] : ''; });
  const exam = [];
  for (const p of parts) {
    if (!p.h) continue;
    const body = p.lines.join('\n').trim(); // 急診明細每格本來就是一行（沒有硬折行），維持原本的列結構、不再用 reflow 亂併
    if (!body) continue;
    if (ER_KEEP.some((k) => p.h.startsWith(k))) out.sec[ER_KEEP.find((k) => p.h.startsWith(k))] = body.slice(0, 3000);
    else if (!/^(\[|建置)/.test(p.h)) exam.push(`${p.h}：${body.replace(/\n/g, ' ')}`);
  }
  out.exam = exam.join('；').slice(0, 2500);
  return out;
}

/* 清單裡挑「日期最新」的一列（不假設排序）：dateOf(tr) 回傳可比較的字串 */
function latestRow(rows, dateOf) {
  let best = null; let bd = '';
  for (const tr of rows) { const d = dateOf(tr); if (d && (best === null || d > bd)) { best = tr; bd = d; } }
  return best;
}



/* ---- format ---- */
/* ===== 把擷取到的資料整理成給 Claude 的 Markdown（純函式） ===== */

const vv = (x) => (x == null || x === '' ? '—' : x);
const rng = (arr) => {
  const v = arr.filter((x) => x != null);
  if (!v.length) return '—';
  const a = Math.min(...v);
  const b = Math.max(...v);
  return a === b ? String(a) : `${a}–${b}`;
};
const groupByDay = (rows) => rows.reduce((m, r) => { (m[r.t.slice(0, 10)] = m[r.t.slice(0, 10)] || []).push(r); return m; }, {});
const stamp = (ts) => (ts ? fmtDT(new Date(ts)) : '');

function renderTPR(rows, opts) {
  if (!rows || !rows.length) return '（無資料）';
  const days = groupByDay(rows);
  const keys = Object.keys(days).sort().slice(-((opts && opts.days) || 3));
  const tbl = keys.map((k) => {
    const a = days[k];
    return [k.slice(5), rng(a.map((x) => x.T)), rng(a.map((x) => x.SBP)), rng(a.map((x) => x.DBP)), rng(a.map((x) => x.HR)), rng(a.map((x) => x.RR)), a.length];
  });
  const l = rows[rows.length - 1];
  return mdTable(['日期', '體溫', '收縮壓', '舒張壓', '心跳', '呼吸', '筆數'], tbl) +
    `\n最近一筆（${l.t}）：T ${vv(l.T)}｜BP ${vv(l.SBP)}/${vv(l.DBP)}｜HR ${vv(l.HR)}｜RR ${vv(l.RR)}`;
}

const o2clean = (o) => (/^[A-Za-z\/%]+$/.test(o || '') ? '' : o || '');
function renderSpo2(rows, opts) {
  if (!rows || !rows.length) return '（無資料）';
  const days = groupByDay(rows);
  const keys = Object.keys(days).sort().slice(-((opts && opts.days) || 3));
  const tbl = keys.map((k) => {
    const a = days[k];
    const devs = [...new Set(a.map((x) => [o2clean(x.o2), x.dev].filter(Boolean).join(' ')).filter(Boolean))].slice(0, 3).join('；');
    return [k.slice(5), rng(a.map((x) => x.spo2)), devs || '—', a.length];
  });
  const l = rows[rows.length - 1];
  return mdTable(['日期', 'SpO2', '給氧／裝置', '筆數'], tbl) + `\n最近一筆（${l.t}）：SpO2 ${vv(l.spo2)}｜${vv([o2clean(l.o2), l.dev].filter(Boolean).join(' '))}`;
}

const LAB_PRIORITY = {
  CBC: ['WBC', 'HGB', 'HCT', 'PLT', 'SEG', 'LYM', 'BAND', 'INR(PT)', 'PT', 'APTT'],
  SMAC: ['NA', 'K', 'CL', 'CREA', 'eGFR(EPI)', 'BUN', 'CA', 'IP', 'UA', 'GLU', 'ALB', 'ALT', 'AST', 'BILIT', 'CRP', 'LDH'],
};
function renderLabTable(tbl, last) {
  last = last || 6;
  const rows = tbl.rows.slice(-last);
  if (!rows.length) return '（無資料）';
  const key = Object.keys(LAB_PRIORITY).find((k) => new RegExp(k, 'i').test(tbl.type || ''));
  let idx = [];
  if (key) idx = LAB_PRIORITY[key].map((c) => tbl.cols.indexOf(c)).filter((i) => i >= 0);
  if (!idx.length) {
    const tail = rows.slice(-3);
    idx = tbl.cols.map((c, i) => i).filter((i) => tbl.cols[i] !== '日期' && tail.some((r) => numFrom(r.vals[i]) != null)).slice(0, 14);
  }
  // 整段都沒有值的欄位不顯示
  idx = idx.filter((i) => rows.some((r) => r.vals[i] !== '' && r.vals[i] !== '-'));
  if (!idx.length) return '（無資料）';
  const shown = rows.filter((r) => idx.some((i) => r.vals[i] !== '' && r.vals[i] !== '-'));
  if (!shown.length) return '（無資料）';
  const headers = ['日期', ...idx.map((i) => tbl.cols[i])];
  const body = shown.map((r, ri) => [
    r.t.slice(2, 16),
    ...idx.map((i) => {
      const cur = r.vals[i];
      const prev = ri > 0 ? shown[ri - 1].vals[i] : null;
      const dir = cur !== '' ? labDir(tbl.cols[i], cur, r.red ? r.red[i] : null) : '';
      const mark = dir === '!' ? '(異常)' : dir ? `(${dir})` : '';
      return ri === shown.length - 1 && prev != null && cur !== '' ? `${cur}${mark}${trendArrow(prev, cur)}` : cur + mark;
    }),
  ]);
  return mdTable(headers, body);
}

function renderLabs(labs, last) {
  const keys = Object.keys((labs && labs.tables) || {});
  if (!keys.length) return '（尚未擷取）';
  const none = labs.hours > 0 ? `（過去 ${labs.hours} 小時內沒有新檢驗）` : '（無資料）';
  return keys.map((k) => `**${k}**\n${(labs.tables[k].rows || []).length ? renderLabTable(labs.tables[k], last) : none}`).join('\n\n');
}

function renderReports(rep, opts) {
  if (!rep || !rep.list) return '（尚未擷取）';
  const days = opts && opts.reportDays != null ? opts.reportDays : 14; // 日曆日：1＝今天＋昨天；0＝不限（從入院那天算起）
  const now = (opts && opts.now) || new Date();
  const since = dayCut(days, now, opts && opts.since);
  const rows = rep.list
    .filter((r) => { const d = parseDT(r.date, ''); return d && d >= since; })
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
    .slice(0, days > 0 ? 40 : 200)
    .map((r) => [r.date, r.name, r.spec, r.cat]);
  let s = mdTable(['報告日期', '項目', '檢體', '類別'], rows);
  if (rep.details && rep.details.length) {
    s += '\n\n' + rep.details.map((d) => `**${d.date} ${d.name}**\n${d.text}`).join('\n\n');
  }
  return s;
}

function renderHW(hw) {
  const r = hw && hw.rows && hw.rows[hw.rows.length - 1];
  if (!r) return '（無資料）';
  return [r.h != null && `身高 ${r.h} cm`, r.w != null && `體重 ${r.w} kg`, r.bmi != null && `BMI ${r.bmi}`, r.bsa != null && `BSA ${r.bsa} m²`].filter(Boolean).join('｜') + `（${r.t}）`;
}

function renderSurgery(sg) {
  if (!sg) return '（尚未擷取）';
  const list = sg.list || [];
  if (!list.length) return sg.hours > 0 ? `（過去 ${sg.hours} 小時內沒有手術）` : '（沒有手術紀錄）';
  const head = mdTable(['手術日期', '手術名稱', '主刀', '術前診斷', '術後診斷', '麻醉方式'], list.map((r) => [r.date, r.name, r.surgeon, r.pre, r.post, r.anes]));
  const hasBody = (r) => !!(r.findings || (r.names && r.names.length) || (r.icd && r.icd.length) || (r.joint && r.joint.length));
  const det = list.filter(hasBody).map((r) => {
    const l = [`**${r.date} ${r.name}**`];
    if (r.names && r.names.length) l.push('手術名稱：' + r.names.join('；'));
    if (r.icd && r.icd.length) l.push('ICD10：' + r.icd.join('；'));
    if (r.joint && r.joint.length) l.push('人工關節：' + r.joint.join('；'));
    if (r.findings) l.push('手術發現暨程序：\n' + r.findings);
    return l.join('\n');
  });
  const why = { c: '沒有擷取內文（超過只抓最近筆數的上限或不在時間範圍）', e: 'HIS 這筆手術紀錄本身沒有內文', f: '點開了但沒讀到內文' };
  const nod = list.filter((r) => !hasBody(r)).map((r) => `- ${r.date} ${r.name}：${why[r.nb || (r.parsed ? 'e' : 'c')]}`);
  return head + (det.length ? '\n\n' + det.join('\n\n') : '') + (nod.length ? '\n\n' + nod.join('\n') : '');
}

function renderOrders(o) {
  if (!o) return '（尚未擷取）';
  const ex = mdTable(['預檢日期', '時間', '名稱', '檢體', '緊急度', '狀態'], (o.exams || []).slice(0, 40).map((r) => [r.date, r.time, r.name, r.spec, r.urgency, r.status]));
  const tr = (o.trt || []).length ? '\n\n處置類醫囑\n' + mdTable(['生效日期', '時間', '名稱', '狀態'], o.trt.slice(0, 30).map((r) => [r.date, r.time, r.name, r.status])) : '';
  return `檢查檢驗醫囑\n${ex}${tr}`;
}

function isRecent(str) { const d = parseDT(str, ''); return !!d && d.getTime() >= Date.now() - 86400000; }

function renderTreat(t) {
  if (!t) return '（尚未擷取）';
  let s = mdTable(['生效／建立日期（★＝24 小時內）', '處置', '別名', '內容註記', '頻次', '狀態'], (t.items || []).slice(0, 30).map((r) => [(isRecent(r.date) ? '★' : '') + r.date, r.name, r.alias, r.note, r.freq, r.status]));
  if (t.diagnoses && t.diagnoses.length) s += '\n\n住院診斷\n' + t.diagnoses.map((x) => '- ' + x).join('\n');
  const al = realAllergies(t.allergies);
  s += al.length ? '\n\n過敏\n' + al.map((x) => '- ' + x).join('\n') : '\n\n過敏：無';
  return s;
}

function renderMeds(m) {
  if (!m) return '（尚未擷取）';
  if (!m.length) return '（目前沒有使用中的藥品）';
  const day = (st) => { const d = parseDT(st, ''); return d ? Math.max(1, Math.floor((new Date().setHours(0, 0, 0, 0) - d.setHours(0, 0, 0, 0)) / 86400000) + 1) : ''; };
  return mdTable(['藥名', '劑量', '途徑', '頻次', '開始日期', '已用天數', '醫囑天數', '註'], m.slice(0, 60).map((r) => [r.name, r.dose, r.route, r.freq, r.start ? fmtD(parseDT(r.start, '') || new Date(0)) : '', day(r.start), r.days, r.note]));
}

function renderNotes(n) {
  if (!n) return '（尚未擷取）';
  return mdTable(['日期', '時間', '病房', '類別', '簽'], n.slice(-12).map((r) => [r.date, r.time, r.ward, r.type, r.signed]));
}
const NOTE_ORDER = ['病情描述', '主觀資料', '客觀資料', '診斷', '治療計畫'];
function renderNoteBodies(bodies) {
  if (!bodies || !bodies.length) return '';
  return bodies.map((b) => {
    const keys = NOTE_ORDER.filter((k) => b.sec[k]).concat(Object.keys(b.sec).filter((k) => !NOTE_ORDER.includes(k)));
    return `#### 病程紀錄 ${b.dt}\n` + keys.map((k) => `**${k}**\n${b.sec[k]}`).join('\n\n');
  }).join('\n\n');
}

function renderNis(nis) {
  if (!nis || !nis.days) return '（尚未擷取）';
  const today = fmtD(new Date()).replace(/\//g, '/');
  const dates = Object.keys(nis.days).filter((d) => d <= today).sort().slice(-7);
  const rows = nis.order
    .filter((k) => !/^-+$/.test(k.split('／').pop()))
    .map((k) => [k, ...dates.map((d) => (nis.days[d] && nis.days[d][k] != null ? nis.days[d][k] : ''))])
    .filter((r) => r.slice(1).some((x) => x) && !r.slice(1).every((x) => x === r[0].split('／').pop()));
  const dr = hasDrain(nis, dates) ? '' : '引流明細：無（NIS 沒有引流紀錄）\n\n';
  return dr + mdTable(['項目', ...dates.map((d) => d.slice(5))], rows);
}

function renderNursing(n) {
  if (!n) return '（尚未擷取）';
  if (!n.records.length) return n.hours > 0 ? `（過去 ${n.hours} 小時沒有護理紀錄）` : '（沒有護理紀錄）';
  return n.records.map((r) => `- ${r.time}（${r.ward} ${r.bed}）\n${r.content.split('\n').map((l) => '  ' + l).join('\n')}`).join('\n');
}

const DC_TITLE = { 入院診斷: '入院診斷', 出院診斷: '出院診斷', 主訴: '主訴', 病史: '病史', 特殊病史: '特殊病史', 過去病史: '過去病史', 個人習慣及過敏史: '個人習慣及過敏史', 家族病史: '家族病史', 住院治療經過: '住院治療經過', 合併症: '合併症', 放射線報告: '放射線報告', 出院指示: '出院指示', 出院帶回藥: '出院帶回藥' };
function renderDischarge(d) {
  if (!d) return '（尚未擷取）';
  const one = renderDischargeOne(d);
  const oth = (d.others || []).map((x, i) => `#### 更早一次出院病摘（${i + 2}）\n${renderDischargeOne(x)}`).join('\n\n');
  return one + (oth ? '\n\n' + oth : '');
}
function renderDischargeOne(d) {
  const head = [d.admit && `入院 ${d.admit}`, d.discharge && `出院 ${d.discharge}`, d.days && `住院 ${d.days} 天${d.dept ? `（${d.dept}）` : ''}`].filter(Boolean).join('｜');
  // 資料包只放這五段；其他欄位（特殊病史、體檢、合併症、放射線報告、出院指示、帶回藥…）解析後仍存在 d.sec，之後要「讀全部出院病摘」時直接取用
  const body = DC_SHOW.filter((k) => d.sec && d.sec[k]).map((k) => `**${DC_TITLE[k]}**\n${d.sec[k]}`).join('\n\n');
  return (head ? head + '\n\n' : '') + (body || '（沒有內文）');
}
function renderOpd(o) {
  if (!o) return '（尚未擷取）';
  const head = [o.date, o.dept].filter(Boolean).join('｜');
  const hist = (o.hist && o.hist.length) ? `近一年門診（科別／次數／最近一次）：${o.hist.map((h) => `${h.dept} ${h.n} 次（${h.last}）`).join('、')}\n` : (o.hist ? '近一年門診：無\n' : '');
  const soap = ['S', 'O', 'A', 'P'].filter((k) => o.soap && o.soap[k]).map((k) => `**${k}**\n${o.soap[k]}`).join('\n\n');
  const meds = (o.meds || []).length ? '\n\n**門診用藥**\n' + mdTable(['藥名', '劑量', '途徑', '天數', '頻次', '開始'], o.meds.map((m) => [m.name, m.dose, m.route, m.days, m.freq, m.start])) : '';
  const ord = (o.orders || []).length ? '\n\n**門診醫囑**：' + o.orders.join('、') : '';
  const oth = (o.others || []).map((x) => {
    const sp = ['S', 'O', 'A', 'P'].filter((k) => x.soap && x.soap[k]).map((k) => `**${k}**\n${x.soap[k]}`).join('\n\n');
    const od = (x.orders || []).length ? '\n\n**醫囑**：' + x.orders.join('、') : '';
    return `#### 各科最新一筆：${[x.date, x.dept].filter(Boolean).join('｜')}\n${x.vit ? x.vit + '\n' : ''}\n${sp || '（沒有內文）'}${od}`;
  }).join('\n\n');
  return hist + (hist ? '\n' : '') + (head ? '最近一次：' + head + '\n' : '') + (o.vit ? o.vit + '\n' : '') + '\n' + (soap || '（沒有內文）') + meds + ord + (oth ? '\n\n' + oth : '');
}
function renderEr(e) {
  if (!e) return '（尚未擷取）';
  const head = [e.date, e.when && `建置 ${e.when}`].filter(Boolean).join('｜');
  const body = ['主訴', '現在疾病', '過去病史', '生命徵象', '現況', '初步診斷'].filter((k) => e.sec && e.sec[k]).map((k) => `**${k}**\n${e.sec[k]}`).join('\n\n');
  return (head ? head + '\n\n' : '') + (body || '（沒有內文）') + (e.exam ? `\n\n**理學檢查**\n${e.exam}` : '');
}

function renderExtra(e) {
  if (!e || !e.pages || !e.pages.length) return '';
  return e.pages.map((p) => `### 補充：${p.label}\n${p.text}`).join('\n\n');
}

/* 住院病摘（入院紀錄）：主訴／現在疾病／過去病史／臆斷；臆斷已先去掉和過去病史重複的行 */
function renderAdmission(a) {
  if (!a) return '（尚未擷取）';
  if (a.skip) return `與最新出院病摘（入院 ${a.admit}）是同一次入院，只讀出院病摘。`;
  const head = [a.admit && `入院 ${a.admit}`, a.dept].filter(Boolean).join('｜');
  const body = ['主訴', '現在疾病', '過去病史', '臆斷'].map((k) => {
    if (k === '臆斷' && !(a.sec && a.sec[k])) return a.impSame ? `**${k}**\n（與過去病史相同，已省略）` : '';
    return a.sec && a.sec[k] ? `**${k}**${k === '臆斷' ? '（已略過與過去病史重複的行）' : ''}\n${a.sec[k]}` : '';
  }).filter(Boolean).join('\n\n');
  return (head ? head + '\n\n' : '') + (body || '（沒有內文）');
}

const PROMPTS = {
  A: '以下是病人（床號 {alias}）去識別化後的資料。請用 problem-oriented 格式幫我整理查房前重點：\n1. 一句話摘要與目前主要問題\n2. 過去 24 小時重要事件（含護理紀錄）\n3. 各問題的目前狀態與趨勢（生命徵象、檢驗、I/O 與引流、用藥天數）\n4. 今天查房建議確認或待追蹤的事項\n資料缺漏處請直接標示「未取得」，不要推測。',
  B: '以下是病人（床號 {alias}）去識別化後的過去資料。請整理成接新病人用的摘要：過去病史、慢性病與長期用藥、過敏、baseline 檢驗、重要檢查，並列出還需要向病人或家屬確認的事項。缺漏處請標示。',
  C: '以下是新病人（床號 {alias}）去識別化後的資料。請整理成 case conference 報告格式：CC、HPI、PMH、Physical、Lab/Image、Assessment、Plan，並列出可準備的討論問題。缺漏處請標示，不要推測。',
};

function buildPack(alias, mods, opts) {
  opts = opts || {};
  const mode = opts.mode || 'A';
  const M = mods || {};
  const sec = (title, mod, body) => `### ${title}${mod && mod.ts ? `（擷取於 ${stamp(mod.ts)}）` : ''}\n${body}`;
  const parts = [];
  parts.push(`# 病人資料包｜${alias}｜${fmtDT(new Date())}`);
  parts.push('> 不含姓名、病歷號、出生日期與記錄人員。內容僅為擷取當下的快照。');
  parts.push('## 請 Claude 協助\n' + (PROMPTS[mode] || PROMPTS.A).replace('{alias}', alias));
  parts.push('## 資料');
  let admitD = null;
  if (M.admit && (M.admit.age || M.admit.dept)) parts.push(['年齡：' + (M.admit.age || ''), M.admit.dept ? '科別：' + M.admit.dept : ''].filter((x) => !/：$/.test(x) && x).join('　'));
  if (M.admit && M.admit.start) {
    admitD = new Date(M.admit.start.replace(/\//g, '-').replace(' ', 'T') + ':00');
    const dn = Math.floor((Date.now() - admitD.getTime()) / 86400000) + 1;
    parts.push(`本次入院：${M.admit.start}（住院第 ${dn} 天）`);
  }
  const off = new Set((opts && opts.off) || []); // 這個套餐刻意沒抓的項目：沒有資料時整段不列（不是「尚未擷取」）
  const addSec = (key, title, mod, body) => { if (!mod && off.has(key)) return; parts.push(sec(title, mod, body)); };
  if (M.hint && M.hint.text) parts.push(sec('住院註記提示（病人首頁）', M.hint, M.hint.text));
  addSec('tpr', '生命徵象（TPR）', M.tpr, M.tpr ? renderTPR(M.tpr.rows, opts) : '（尚未擷取）');
  addSec('tpr', '血氧', M.spo2, M.spo2 ? renderSpo2(M.spo2.rows, opts) : '（尚未擷取）');
  parts.push(sec('身高體重（最近一筆）', M.hw, M.hw ? renderHW(M.hw) : '（尚未擷取）'));
  parts.push(sec('檢驗（累積報告）', M.labs, renderLabs(M.labs, opts && opts.labRows)));
  parts.push(sec('一般報告（檢查、病理等）', M.reports, renderReports(M.reports, Object.assign({}, opts, { since: admitD }))));
  parts.push(sec('手術紀錄', M.surgery, renderSurgery(M.surgery)));
  if (M.admission) parts.push(sec(M.admission.skip ? '住院病摘' : '住院病摘（入院紀錄）', M.admission, renderAdmission(M.admission)));
  if (M.discharge) parts.push(sec((M.discharge.others || []).length ? `出院病摘（最近 ${M.discharge.others.length + 1} 次，新到舊）` : '出院病摘（最近一次）', M.discharge, renderDischarge(M.discharge)));
  if (M.opd) parts.push(sec('門診紀錄（最近一次）', M.opd, renderOpd(M.opd)));
  if (M.er) parts.push(sec('急診紀錄（最近一次）', M.er, renderEr(M.er)));
  addSec('nis', 'I/O、引流、體重、術後天數（NIS）', M.nis, renderNis(M.nis));
  addSec('meds', '目前使用中藥品（住院處方）', M.meds, M.meds ? renderMeds(M.meds.items) : '（尚未擷取）');
  addSec('orders', '檢查／檢驗醫囑', M.orders, renderOrders(M.orders));
  addSec('treat', '治療處置與診斷、過敏', M.treat, renderTreat(M.treat));
  addSec('notes', '病程紀錄清單', M.notes, M.notes ? renderNotes(M.notes.items) : '（尚未擷取）');
  if (M.notes && M.notes.bodies && M.notes.bodies.length) {
    const nb = M.notes.bodies;
    const lab = M.notes.hours > 0 ? (M.notes.fallback ? `${M.notes.hours} 小時內沒有新病程，附最新一篇` : `過去 ${M.notes.hours} 小時，${nb.length} 篇，新到舊`) : `全部 ${nb.length} 篇，新到舊`;
    parts.push(sec(`病程紀錄內文（${lab}）`, M.notes, renderNoteBodies(nb)));
  }
  addSec('nursing', (M.nursing && M.nursing.hours === 0) ? '護理紀錄（本次住院全部）' : `護理紀錄（過去 ${(M.nursing && M.nursing.hours) || 24} 小時）`, M.nursing, renderNursing(M.nursing));
  addSec('nurseAdm', '護理入院評估（NIS）', M.nurseAdm, M.nurseAdm ? ((M.nurseAdm.rows && M.nurseAdm.rows.length ? nurseAdmTableMd(M.nurseAdm.rows) : M.nurseAdm.text) || '（沒有內容）') : '（尚未擷取）');
  const extra = renderExtra(M.extra);
  if (extra) parts.push(extra);
  return parts.join('\n\n') + '\n';
}



/* ---- card-core ---- */
/* ===== 病人卡片：壓縮／分幀／組裝／渲染（純函式，無外部相依；腳本和手機檢視頁共用） ===== */

const cEsc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- 壓縮與編碼 ---------- */
function bytesToB64url(u8) {
  let s = '';
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64urlToBytes(b64) {
  const s = atob(b64.replace(/-/g, '+').replace(/_/g, '/'));
  const u8 = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) u8[i] = s.charCodeAt(i);
  return u8;
}
async function streamBytes(stream, u8) {
  const w = stream.writable.getWriter();
  w.write(u8);
  w.close();
  return new Uint8Array(await new Response(stream.readable).arrayBuffer());
}
async function packCard(card) {
  const raw = new TextEncoder().encode(JSON.stringify(card));
  return bytesToB64url(await streamBytes(new CompressionStream('deflate-raw'), raw));
}
async function unpackCard(b64) {
  const raw = await streamBytes(new DecompressionStream('deflate-raw'), b64urlToBytes(b64));
  return JSON.parse(new TextDecoder().decode(raw));
}

/* ---------- 分幀：HW1.<id>.<第幾幀>.<共幾幀>.<內容> ---------- */
function toFrames(b64, size) {
  size = size || 450;
  const id = Math.random().toString(36).slice(2, 6).padEnd(4, '0');
  const n = Math.max(1, Math.ceil(b64.length / size));
  const out = [];
  for (let i = 0; i < n; i++) out.push(`HW1.${id}.${i + 1}.${n}.${b64.slice(i * size, (i + 1) * size)}`);
  return out;
}
class FrameAsm {
  constructor() { this.reset(); }
  reset() { this.id = null; this.n = 0; this.parts = {}; }
  get got() { return Object.keys(this.parts).length; }
  /* 回傳 { ok, id, got, n, done, b64 }；不是我們的格式就 ok:false */
  add(text) {
    const m = /^HW1\.([0-9a-z]{4})\.(\d+)\.(\d+)\.([A-Za-z0-9_-]*)$/.exec(String(text || '').trim());
    if (!m) return { ok: false };
    const [, id, i, n, body] = m;
    if (id !== this.id || +n !== this.n) { this.reset(); this.id = id; this.n = +n; }
    this.parts[+i] = body;
    const done = this.got === this.n;
    let b64 = null;
    if (done) { b64 = ''; for (let k = 1; k <= this.n; k++) b64 += this.parts[k]; }
    return { ok: true, id, got: this.got, n: this.n, done, b64 };
  }
}

/* ---------- 渲染 ---------- */
const CARD_CSS = `
.hwc{--bg:#fff;--bg2:#f4f5f7;--tx:#191919;--tx2:#666;--ln:#e3e5e8;--s1:#257de0;--s2:#f47230;--hi:#c9261b;--lo:#16803a;--new:#fff1c2;--newb:#e0a800;font:15px/1.45 -apple-system,"PingFang TC","Noto Sans TC",sans-serif;color:var(--tx);background:var(--bg);}
@media (prefers-color-scheme:dark){.hwc{--bg:#191919;--bg2:#242424;--tx:#efefef;--tx2:#9c9c9c;--ln:#333;--s1:#338ced;--s2:#e76624;--hi:#ff7b70;--lo:#4cc77a;--new:#4a3d12;--newb:#e0b83a;}}
.hwc.l{--bg:#fff;--bg2:#f4f5f7;--tx:#191919;--tx2:#666;--ln:#e3e5e8;--s1:#257de0;--s2:#f47230;--hi:#c9261b;--lo:#16803a;--new:#fff1c2;--newb:#e0a800}
.hwc.d{--bg:#191919;--bg2:#242424;--tx:#efefef;--tx2:#9c9c9c;--ln:#333;--s1:#338ced;--s2:#e76624;--hi:#ff7b70;--lo:#4cc77a;--new:#4a3d12;--newb:#e0b83a}
.hwc h2{font-size:13px;font-weight:600;color:var(--tx2);margin:18px 0 6px;letter-spacing:.04em}
.hwc .hd{display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap}
.hwc .bed{font-size:22px;font-weight:700}
.hwc .sub{color:var(--tx2);font-size:12px}
.hwc .vit{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}
.hwc .cell{background:var(--bg2);border-radius:10px;padding:8px 10px}
.hwc .cell .l{font-size:12px;color:var(--tx2);display:flex;justify-content:space-between}
.hwc .cell .v{font-size:22px;font-weight:650;font-variant-numeric:tabular-nums}
.hwc .cell .r{font-size:11px;color:var(--tx2);font-variant-numeric:tabular-nums}
.hwc svg{display:block;width:100%;height:auto}
.hwc table{border-collapse:collapse;width:100%;font-size:13px;font-variant-numeric:tabular-nums}
.hwc th,.hwc td{padding:3px 6px;border-bottom:1px solid var(--ln);text-align:right;vertical-align:top}
.hwc th:first-child,.hwc td:first-child{text-align:left}
.hwc table,.hwc td{color:var(--tx)}
.hwc th{font-weight:500;color:var(--tx2);font-size:12px}
.hwc td.last{font-weight:700}
.hwc .chip{display:inline-block;border:1px solid var(--s1);color:var(--tx);border-radius:999px;padding:0 8px;font-size:12px;margin-left:6px;white-space:nowrap}
.hwc .med{display:flex;justify-content:space-between;gap:8px;padding:3px 0;border-bottom:1px solid var(--ln);font-size:13px}
.hwc .med .n{flex:1;min-width:0;word-break:break-word}
.hwc .med .d{color:var(--tx2);white-space:nowrap}
.hwc .tl{border-left:2px solid var(--ln);margin-left:4px;padding-left:10px}
.hwc .tl .ev{margin:0 0 8px;font-size:13px}
.hwc .tl .ev{white-space:pre-line;overflow-wrap:anywhere}
.hwc .tl .ev b{font-variant-numeric:tabular-nums;color:var(--tx2);font-weight:600;font-size:12px;display:block}
.hwc details{border-bottom:1px solid var(--ln);padding:3px 0}
.hwc summary{cursor:pointer;font-size:13px;color:var(--tx)}
.hwc .nat{width:100%;border-collapse:collapse;font-size:13px;margin:4px 0 6px}.hwc .nat th{width:34%;text-align:left;font-weight:600;vertical-align:top;padding:5px 8px 5px 10px;border-top:1px solid var(--ln);color:var(--sub)}.hwc .nat td{padding:5px 6px;border-top:1px solid var(--ln);word-break:break-word}.hwc .nat .nas td{background:var(--bg2);font-weight:700;padding:5px 10px;border-top:1px solid var(--ln)}
.hwc .pre{white-space:pre-wrap;word-break:break-word;font-size:13px;color:var(--tx);padding:4px 0 6px 10px}
.hwc td.nw{white-space:nowrap}
.hwc td.hi{color:var(--hi);font-weight:700}
.hwc td.lo{color:var(--lo);font-weight:700}
.hwc td.ab{color:var(--hi);font-weight:700}
.hwc td .fl{font-size:10px;margin-left:1px;vertical-align:super}
.hwc .med.new,.hwc tr.new td{background:var(--new)}
.hwc .med.new{border-left:3px solid var(--newb);padding-left:5px}
.hwc tr.new td:first-child{box-shadow:inset 3px 0 0 var(--newb)}
.hwc .tag{display:inline-block;font-size:10px;font-weight:700;border:1px solid var(--newb);border-radius:4px;padding:0 3px;margin-right:4px;color:var(--tx)}
.hwc .leg{font-size:11px;color:var(--tx2);margin-top:6px}
.hwc .leg i{font-style:normal;font-weight:700}
.hwc .spp{position:relative}
.hwc .tkr{position:relative;height:12px}
.hwc .spk .mx,.hwc .spk .mn{position:absolute;left:3px;font-size:10px;line-height:1;color:var(--tx2);font-variant-numeric:tabular-nums;pointer-events:none;background:var(--bg2);padding:0 2px;border-radius:3px}
.hwc .spk .tk{position:absolute;top:1px;font-size:10px;line-height:1;color:var(--tx2);transform:translateX(-50%);white-space:nowrap}
.hwc .kv{font-size:13px;margin:1px 0}
.hwc .kv b{display:inline-block;min-width:4.5em;color:var(--tx2);font-weight:500;margin-right:6px}
.hwc .empty{color:var(--tx2);font-size:13px}
.hwc tr.lz{cursor:pointer;-webkit-tap-highlight-color:rgba(37,125,224,.18)}.hwc tr.lz:active td{background:var(--bg2)}
.hwc .cell[data-vz]{cursor:pointer;-webkit-tap-highlight-color:rgba(37,125,224,.18)}
.hwc .cell .zh{font-size:10px;color:var(--s1);text-align:right;margin-top:1px}
.hwc .sec{display:block}
.hwc .allergy{border-left:3px solid var(--s2);padding:2px 8px;margin:2px 0;font-size:13px}
`;

const nf = (x) => (x == null || x === '' || Number.isNaN(x) ? null : x);
const f1 = (x) => (x == null ? '—' : Number.isInteger(x) ? String(x) : String(Math.round(x * 10) / 10));
const two = (n) => String(n).padStart(2, '0');
const fmtMin = (m) => { const d = new Date(m * 60000); return `${two(d.getMonth() + 1)}/${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`; };
const fmtDay = (m) => { const d = new Date(m * 60000); return `${two(d.getMonth() + 1)}/${two(d.getDate())}`; };

/* 迷你趨勢圖：series = [{ pts:[[offsetMin, value|null]...], cls:'s1' }]，x 軸是「距擷取時間幾分鐘前」
   畫出最高／最低值的橫線與數字（HTML 疊在圖上，避免字被縮放），底下標每天 00:00 的日期刻度 */
function sparkSvg(series, label) {
  const W = 320;
  const H = 82;
  const P = { l: 4, r: 6, t: 14, b: 24 };
  const all = series.flatMap((s) => s.pts.filter((p) => nf(p[1]) != null));
  if (!all.length) return '<div class="empty">（沒有資料）</div>';
  const xmin = Math.min(-24 * 60, ...all.map((p) => p[0]));
  const xs = (x) => P.l + ((x - xmin) / (0 - xmin)) * (W - P.l - P.r);
  const dmin = Math.min(...all.map((p) => p[1]));
  const dmax = Math.max(...all.map((p) => p[1]));
  let ymin = dmin;
  let ymax = dmax;
  if (ymax - ymin < 1e-9) { ymin -= 1; ymax += 1; }
  const ys = (y) => H - P.b - ((y - ymin) / (ymax - ymin)) * (H - P.t - P.b);
  const colour = { s1: 'var(--s1)', s2: 'var(--s2)' };
  let g = '';
  // 每天 00:00 的刻度
  const ticks = [];
  const t0 = card_ts_ref.v + xmin;
  const d0 = new Date(t0 * 60000);
  d0.setHours(24, 0, 0, 0);
  for (let m = Math.round(d0.getTime() / 60000); m < card_ts_ref.v; m += 1440) {
    const x = m - card_ts_ref.v;
    ticks.push({ x, lab: fmtDay(m) });
    g += `<line x1="${xs(x).toFixed(1)}" x2="${xs(x).toFixed(1)}" y1="${P.t - 4}" y2="${H - P.b + 2}" style="stroke:var(--ln);stroke-width:1"/>`;
  }
  g += `<line x1="${P.l}" x2="${W - P.r}" y1="${H - P.b + 2}" y2="${H - P.b + 2}" style="stroke:var(--ln);stroke-width:1"/>`;
  // 最高／最低線
  const guide = (y) => `<line x1="${P.l}" x2="${W - P.r}" y1="${ys(y).toFixed(1)}" y2="${ys(y).toFixed(1)}" style="stroke:var(--tx2);stroke-width:1;stroke-dasharray:3 3;opacity:.6"/>`;
  g += guide(dmax);
  if (dmin !== dmax) g += guide(dmin);
  for (const s of series) {
    const segs = [];
    let cur = [];
    for (const p of s.pts) {
      if (nf(p[1]) == null) { if (cur.length) segs.push(cur); cur = []; } else cur.push(p);
    }
    if (cur.length) segs.push(cur);
    const c = colour[s.cls] || colour.s1;
    for (const sg of segs) {
      if (sg.length === 1) g += `<circle cx="${xs(sg[0][0]).toFixed(1)}" cy="${ys(sg[0][1]).toFixed(1)}" r="2.5" style="fill:${c}"/>`;
      else g += `<polyline fill="none" style="stroke:${c};stroke-width:2;stroke-linejoin:round;stroke-linecap:round" points="${sg.map((p) => `${xs(p[0]).toFixed(1)},${ys(p[1]).toFixed(1)}`).join(' ')}"/>`;
    }
    const last = [...s.pts].reverse().find((p) => nf(p[1]) != null);
    if (last) g += `<circle cx="${xs(last[0]).toFixed(1)}" cy="${ys(last[1]).toFixed(1)}" r="4" style="fill:${c};stroke:var(--bg2);stroke-width:2"/>`;
  }
  const pct = (y) => ((ys(y) / H) * 100).toFixed(1);
  let lab = `<span class="mx" style="top:${pct(dmax)}%;transform:translateY(-105%)">${cEsc(f1(dmax))}</span>`;
  if (dmin !== dmax) lab += `<span class="mn" style="top:${pct(dmin)}%;transform:translateY(5%)">${cEsc(f1(dmin))}</span>`;
  const tk = ticks.map((t) => `<span class="tk" style="left:${Math.min(94, Math.max(6, (xs(t.x) / W) * 100)).toFixed(1)}%">${cEsc(t.lab)}</span>`).join('');
  return `<div class="spk"><div class="spp"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${cEsc(label)}，最高 ${cEsc(f1(dmax))}，最低 ${cEsc(f1(dmin))}" preserveAspectRatio="none">${g}</svg>${lab}</div><div class="tkr">${tk}</div></div>`;
}

const lastOf = (rows, i) => { for (let k = rows.length - 1; k >= 0; k--) if (nf(rows[k][i]) != null) return rows[k]; return null; };
const rangeIn = (rows, i, fromMin) => {
  const v = rows.filter((r) => r[0] >= fromMin && nf(r[i]) != null).map((r) => r[i]);
  if (!v.length) return '—';
  const a = Math.min(...v);
  const b = Math.max(...v);
  return a === b ? f1(a) : `${f1(a)}–${f1(b)}`;
};

function vitalCell(label, unit, rows, idxs, cls2, vz) {
  const main = lastOf(rows, idxs[0]);
  let big = main ? f1(main[idxs[0]]) : '—';
  if (idxs.length === 2) { const d = lastOf(rows, idxs[1]); big += '/' + (d ? f1(d[idxs[1]]) : '—'); }
  const series = idxs.map((i, k) => ({ cls: k === 0 ? 's1' : cls2 || 's2', pts: rows.map((r) => [r[0], r[i]]) }));
  const rng = idxs.map((i) => rangeIn(rows, i, -24 * 60)).join(' / ');
  const when = main ? fmtMin(0 + (card_ts_ref.v + main[0])) : '';
  return `<div class="cell"${vz ? ` data-vz="${vz}" role="button" tabindex="0" aria-label="${cEsc(label)}，點一下看放大圖"` : ''}><div class="l"><span>${cEsc(label)}</span><span>${cEsc(when.slice(6))}</span></div>` +
    `<div class="v">${cEsc(big)}<span class="sub"> ${cEsc(unit)}</span></div>${sparkSvg(series, label + ' 趨勢')}` +
    `<div class="r">24h 範圍 ${cEsc(rng)}${idxs.length === 2 ? '（收縮／舒張）' : ''}</div></div>`;
}
/* ===== 生命徵象放大圖（點小圖開啟）：x 軸＝時間（每天 00:00 畫粗線並標日期，其餘每 3／6／12 小時一格），y 軸＝數值，兩軸都有標示；每個量測點都畫圓點，點不多時直接標數字 ===== */
const VZ = {
  t1: { label: '體溫', unit: '°C', src: 'tpr', idx: [1], names: ['體溫'] },
  t23: { label: '血壓', unit: 'mmHg', src: 'tpr', idx: [2, 3], names: ['收縮壓', '舒張壓'] },
  t4: { label: '心跳', unit: '次/分', src: 'tpr', idx: [4], names: ['心跳'] },
  t5: { label: '呼吸', unit: '次/分', src: 'tpr', idx: [5], names: ['呼吸'] },
  s1: { label: '血氧 SpO₂', unit: '%', src: 'spo2', idx: [1], names: ['SpO₂'] },
};
function niceTicks(lo, hi, want) {
  let span = hi - lo;
  if (span <= 0) { lo -= 1; hi += 1; span = 2; }
  const raw = span / Math.max(2, want);
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((x) => x >= raw) || raw;
  const a = Math.floor(lo / step) * step;
  const b = Math.ceil(hi / step) * step;
  const out = [];
  for (let v = a; v <= b + step * 1e-6; v += step) out.push(Math.round(v * 1000) / 1000);
  return out;
}
/* 量測時間分「群」：相鄰兩點相隔太久（超過 3 小時，且超過中位間隔的 4 倍）的空檔不畫，改成兩條波浪線＋「省略」；c＝省略空檔後的連續座標（分鐘） */
function vzClusters(times) {
  const T = [...new Set(times)].sort((a, b) => a - b);
  const gaps = []; for (let i = 1; i < T.length; i++) gaps.push(T[i] - T[i - 1]);
  const med = gaps.length ? gaps.slice().sort((a, b) => a - b)[Math.floor(gaps.length / 2)] : 0;
  const lim = Math.max(180, med * 4);
  const PAD = 10; const MINL = 60;
  const cl = []; let cs = 0; let a = T[0]; let b = T[0];
  const push = () => { const real = b - a + 2 * PAD; const len = Math.max(real, MINL); cl.push({ t0: a - PAD - (len - real) / 2, len, c0: cs }); cs += len; };
  for (let i = 1; i < T.length; i++) { if (T[i] - T[i - 1] > lim) { push(); a = T[i]; } b = T[i]; }
  push();
  return { cl, C: cs };
}
const vzClusterOf = (cl, t) => { for (let k = cl.length - 1; k >= 0; k--) if (t >= cl[k].t0 - 1e-6) return k; return 0; };
function vzClamp(C, v0, v1) { // 檢視範圍（連續座標）：最少 20 分鐘、最多全部
  const minSpan = Math.min(C, 20);
  let span = Math.min(C, Math.max(minSpan, (v1 == null ? C : v1) - (v0 == null ? 0 : v0)));
  let a = v0 == null ? 0 : v0;
  a = Math.max(0, Math.min(C - span, a));
  return { v0: a, v1: a + span };
}
const VZG = (narrow) => ({ W: narrow ? 460 : 720, l: 64, r: 16 });
function vzModel(card, key) {
  const d = VZ[key]; if (!d) return null;
  const rows = (card[d.src] || []).filter((r) => d.idx.some((i) => nf(r[i]) != null));
  if (!rows.length) return null;
  return Object.assign({ d, rows }, vzClusters(rows.map((r) => r[0])));
}
function vitalZoomSvg(card, key, narrow, view) {
  const m = vzModel(card, key);
  if (!VZ[key]) return '';
  if (!m) return '<div class="empty">沒有資料</div>';
  const { d, rows, cl, C } = m;
  const G = VZG(narrow); const W = G.W; const H = narrow ? 480 : 440;
  const P = { l: G.l, r: G.r, t: 40, b: 70 };
  const ts = card.ts;
  const { v0, v1 } = vzClamp(C, view && view.v0, view && view.v1);
  const lo0 = Math.min(...rows.flatMap((r) => d.idx.map((i) => nf(r[i])).filter((v) => v != null)));
  const hi0 = Math.max(...rows.flatMap((r) => d.idx.map((i) => nf(r[i])).filter((v) => v != null)));
  const pad = Math.max((hi0 - lo0) * 0.12, d.unit === '%' ? 1 : 0.5);
  const yt = niceTicks(lo0 - pad, hi0 + pad, 6);
  const ymin = yt[0]; const ymax = yt[yt.length - 1];
  const BW = narrow ? 38 : 40; // 省略空檔的固定寬度
  const cbs = cl.slice(1).map((k) => k.c0).filter((c) => c > v0 + 1e-6 && c < v1 - 1e-6);
  const Wp = W - P.l - P.r;
  const scale = (Wp - cbs.length * BW) / (v1 - v0);
  const xc = (c) => P.l + (c - v0) * scale + BW * cbs.filter((x) => x <= c + 1e-6).length;
  const ys = (v) => H - P.b - ((v - ymin) / (ymax - ymin)) * (H - P.t - P.b);
  const cols = ['var(--s1)', 'var(--s2)'];
  let g = `<defs><clipPath id="vzclip"><rect x="${P.l}" y="${P.t - 14}" width="${Wp}" height="${H - P.b - P.t + 14}"/></clipPath><clipPath id="vzclipx"><rect x="${P.l - 20}" y="0" width="${Wp + 40}" height="${H}"/></clipPath></defs>`;
  for (const v of yt) g += `<line x1="${P.l}" x2="${W - P.r}" y1="${ys(v).toFixed(1)}" y2="${ys(v).toFixed(1)}" style="stroke:var(--ln);stroke-width:1"/><text x="${P.l - 8}" y="${(ys(v) + 5).toFixed(1)}" text-anchor="end" style="fill:var(--tx2);font-size:18px">${cEsc(f1(v))}</text>`;
  // x 軸：每群各自畫時間刻度（每天 00:00 粗線＋日期；刻度密度依目前縮放）
  const steps = [1, 2, 5, 10, 15, 30, 60, 120, 180, 360, 720, 1440];
  const step = steps.find((s) => s * scale >= (narrow ? 62 : 72)) || 1440;
  let g2 = '';
  cl.forEach((k, ki) => {
    const ca = Math.max(k.c0, v0); const cb = Math.min(k.c0 + k.len, v1);
    if (cb <= ca) return;
    const ra = k.t0 + (ca - k.c0); const rb = k.t0 + (cb - k.c0);
    const tz = -new Date((ts + ra) * 60000).getTimezoneOffset();
    const first = Math.ceil((ts + ra + tz) / step) * step - tz;
    let n = 0;
    for (let a = first; a <= ts + rb + 1e-6; a += step) {
      const x = xc(k.c0 + (a - ts - k.t0));
      const dt = new Date(a * 60000);
      const mid = dt.getHours() === 0 && dt.getMinutes() === 0;
      g2 += `<line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${P.t - 6}" y2="${H - P.b}" style="stroke:var(--ln);stroke-width:${mid ? 2 : 1};${mid ? '' : 'stroke-dasharray:3 4;'}"/>`;
      const lab = mid ? fmtDay(a) : step >= 60 && dt.getMinutes() === 0 ? two(dt.getHours()) + ':00' : two(dt.getHours()) + ':' + two(dt.getMinutes());
      g2 += `<text x="${x.toFixed(1)}" y="${H - P.b + 22}" text-anchor="middle" style="fill:${mid ? 'var(--tx)' : 'var(--tx2)'};font-size:17px;${mid ? 'font-weight:700' : ''}">${cEsc(lab)}</text>`;
      if (!mid && n === 0) g2 += `<text x="${x.toFixed(1)}" y="${H - P.b + 41}" text-anchor="middle" style="fill:var(--tx2);font-size:14px">${cEsc(fmtDay(a))}</text>`;
      n++;
    }
  });
  g += `<g clip-path="url(#vzclipx)">${g2}</g>`;
  // 省略的空檔：底色遮住格線，畫兩條波浪線，中間標省略多久
  const wave = (x) => { let s = `M${x.toFixed(1)},${P.t - 6}`; for (let y = P.t - 6, i = 0; y < H - P.b; y += 12, i++) s += i === 0 ? ' q 4 6 0 12' : ' t 0 12'; return `<path d="${s}" fill="none" style="stroke:var(--tx2);stroke-width:1.6"/>`; };
  cl.slice(1).forEach((k, i) => {
    if (!(k.c0 > v0 + 1e-6 && k.c0 < v1 - 1e-6)) return;
    const xb = xc(k.c0) - BW / 2;
    const prev = cl[i]; const gapMin = Math.round(k.t0 - (prev.t0 + prev.len));
    const dur = gapMin >= 1440 ? Math.floor(gapMin / 1440) + '天' + (Math.round((gapMin % 1440) / 60) ? Math.round((gapMin % 1440) / 60) + '小時' : '') : gapMin >= 60 ? Math.round(gapMin / 60) + '小時' : gapMin + '分';
    g += `<rect x="${(xb - BW / 2 + 1).toFixed(1)}" y="${P.t - 8}" width="${BW - 2}" height="${H - P.b - P.t + 8}" style="fill:var(--bg)"/>${wave(xb - 14)}${wave(xb + 14)}<text transform="translate(${xb.toFixed(1)} ${((P.t + H - P.b) / 2).toFixed(1)}) rotate(-90)" text-anchor="middle" style="fill:var(--tx2);font-size:13px">省略 ${cEsc(dur)}</text>`;
  });
  g += `<line x1="${P.l}" x2="${W - P.r}" y1="${H - P.b}" y2="${H - P.b}" style="stroke:var(--tx2);stroke-width:1.5"/><line x1="${P.l}" x2="${P.l}" y1="${P.t - 6}" y2="${H - P.b}" style="stroke:var(--tx2);stroke-width:1.5"/>`;
  g += `<text x="${(P.l + W - P.r) / 2}" y="${H - 8}" text-anchor="middle" style="fill:var(--tx2);font-size:16px">${narrow ? '時間（粗線＝00:00；波浪＝省略）' : '時間（粗線＝每天 00:00；波浪＝省略沒有數據的時段）'}</text>`;
  g += `<text transform="translate(18 ${(P.t + H - P.b) / 2}) rotate(-90)" text-anchor="middle" style="fill:var(--tx2);font-size:18px">${cEsc(d.label)}（${cEsc(d.unit)}）</text>`;
  // 資料點與連線（空檔不連線）；數字只標不會重疊的：最近一筆、最高、最低優先，其餘放大後才會冒出來
  const dense = rows.length > 40;
  const labels = [];
  const gl = [];
  d.idx.forEach((i, k) => {
    const c = cols[k] || cols[0];
    const pts = rows.map((r) => ({ t: r[0], v: nf(r[i]) })).filter((p) => p.v != null).sort((a, b) => a.t - b.t);
    const cpos = (t) => { const kk = cl[vzClusterOf(cl, t)]; return kk.c0 + (t - kk.t0); };
    const segs = []; let cur = []; let pk = -1;
    for (const p of pts) { const ci = vzClusterOf(cl, p.t); if (cur.length && ci !== pk) { segs.push(cur); cur = []; } cur.push(p); pk = ci; }
    if (cur.length) segs.push(cur);
    for (const sg of segs) if (sg.length > 1) gl.push(`<polyline fill="none" style="stroke:${c};stroke-width:2.5;stroke-linejoin:round;stroke-linecap:round" points="${sg.map((p) => `${xc(cpos(p.t)).toFixed(1)},${ys(p.v).toFixed(1)}`).join(' ')}"/>`);
    const vmax = Math.max(...pts.map((p) => p.v)); const vmin = Math.min(...pts.map((p) => p.v));
    pts.forEach((p, pi) => {
      const cc = cpos(p.t);
      if (cc < v0 - 2 || cc > v1 + 2) return;
      const x = xc(cc); const y = ys(p.v);
      gl.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${dense ? 3.6 : 4.5}" style="fill:${c};stroke:var(--bg);stroke-width:1.5"/>`);
      const pr = pi === pts.length - 1 ? 0 : p.v === vmax ? 1 : p.v === vmin ? 2 : 3 + (pts.length - pi) * 1e-3;
      labels.push({ x, y: y + (d.idx.length === 2 && k === 1 ? 22 : -10), txt: f1(p.v), pr });
    });
  });
  g += `<g clip-path="url(#vzclip)">${gl.join('')}</g>`;
  const taken = [];
  for (const L of labels.sort((a, b) => a.pr - b.pr)) {
    const w = L.txt.length * 9 + 6;
    const r = { x0: L.x - w / 2, x1: L.x + w / 2, y0: L.y - 14, y1: L.y + 4 };
    if (r.x0 < P.l - 4 || r.x1 > W - P.r + 4 || taken.some((t) => r.x0 < t.x1 && r.x1 > t.x0 && r.y0 < t.y1 && r.y1 > t.y0)) continue;
    taken.push(r);
    g += `<text x="${L.x.toFixed(1)}" y="${L.y.toFixed(1)}" text-anchor="middle" style="fill:var(--tx);font-size:15px;font-variant-numeric:tabular-nums">${cEsc(L.txt)}</text>`;
  }
  if (d.idx.length === 2) d.names.forEach((nm, k) => { g += `<circle cx="${P.l + 10 + k * 110}" cy="16" r="6" style="fill:${cols[k]}"/><text x="${P.l + 22 + k * 110}" y="22" style="fill:var(--tx);font-size:18px">${cEsc(nm)}</text>`; });
  const lastP = rows.reduce((a, b) => (b[0] > a[0] ? b : a));
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${cEsc(d.label)}放大趨勢圖" style="width:100%;height:auto;max-height:70vh;display:block;touch-action:pan-y;user-select:none;-webkit-user-select:none">${g}</svg><div class="sub" style="margin-top:4px">最近一筆：${cEsc(fmtMin(ts + lastP[0]))}　${d.idx.map((i) => cEsc(f1(nf(lastP[i])))).join(' / ')} ${cEsc(d.unit)}　·　共 ${rows.length} 筆</div>`;
}

/* ===== 檢驗項目放大圖：x＝每次抽血時間（依實際時間間隔排），y＝數值；偏高紅、偏低綠；下方列出每次的原始數值（含非數字結果） ===== */
function labNum(v) { if (v == null || v === '') return null; const m = String(v).replace(/,/g, '').match(/-?\d+(?:\.\d+)?/); return m ? parseFloat(m[0]) : null; }
function labZoomSvg(card, ti, ri, narrow) {
  const tb = (card.labs || [])[ti]; const r = tb && tb.r[ri];
  if (!r) return '<div class="empty">沒有資料</div>';
  const fl = r[3] || '';
  const pts = tb.d.map((t, i) => ({ t, raw: r[1][i], v: labNum(r[1][i]), f: fl[i] || '.' })).filter((p) => p.raw != null && p.raw !== '');
  const num = pts.filter((p) => p.v != null);
  const list = `<table style="margin-top:8px"><tr><th>時間</th><th>結果</th></tr>${pts.slice().reverse().map((p) => `<tr><td>${cEsc(fmtMin(p.t))}</td><td class="${p.f === 'H' ? 'hi' : p.f === 'L' ? 'lo' : p.f === '!' ? 'ab' : ''}">${cEsc(p.raw)}${p.f === 'H' ? ' ↑' : p.f === 'L' ? ' ↓' : ''}</td></tr>`).join('')}</table>`;
  if (!num.length) return `<div class="sub">這個項目的結果不是數字，無法畫趨勢，列出每次結果：</div>${list}`;
  const W = narrow ? 460 : 720; const H = narrow ? 400 : 380;
  const P0 = { l: 64, r: 22, t: 28, b: 58 };
  const lo0 = Math.min(...num.map((p) => p.v)); const hi0 = Math.max(...num.map((p) => p.v));
  const yt = niceTicks(lo0 - Math.max((hi0 - lo0) * 0.15, Math.abs(hi0) * 0.02 + 0.01), hi0 + Math.max((hi0 - lo0) * 0.15, Math.abs(hi0) * 0.02 + 0.01), 5);
  const ymin = yt[0]; const ymax = yt[yt.length - 1];
  const tmin = Math.min(...num.map((p) => p.t)); const tmax = Math.max(...num.map((p) => p.t));
  const spanT = Math.max(tmax - tmin, 1);
  const xs = (t) => (num.length === 1 ? (P0.l + W - P0.r) / 2 : P0.l + 14 + ((t - tmin) / spanT) * (W - P0.l - P0.r - 28));
  const ys = (v) => H - P0.b - ((v - ymin) / (ymax - ymin)) * (H - P0.t - P0.b);
  let g = '';
  for (const v of yt) g += `<line x1="${P0.l}" x2="${W - P0.r}" y1="${ys(v).toFixed(1)}" y2="${ys(v).toFixed(1)}" style="stroke:var(--ln);stroke-width:1"/><text x="${P0.l - 8}" y="${(ys(v) + 5).toFixed(1)}" text-anchor="end" style="fill:var(--tx2);font-size:18px">${cEsc(String(v))}</text>`;
  let lastX = -1e9;
  for (const p of num) { // 每個抽血時間一條垂直線＋日期（太擠就略過標籤）
    const x = xs(p.t);
    g += `<line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${P0.t - 6}" y2="${H - P0.b}" style="stroke:var(--ln);stroke-width:1;stroke-dasharray:3 4"/>`;
    if (x - lastX >= (narrow ? 56 : 64)) { g += `<text x="${x.toFixed(1)}" y="${H - P0.b + 24}" text-anchor="middle" style="fill:var(--tx2);font-size:17px">${cEsc(fmtDay(p.t))}</text>`; lastX = x; }
  }
  g += `<line x1="${P0.l}" x2="${W - P0.r}" y1="${H - P0.b}" y2="${H - P0.b}" style="stroke:var(--tx2);stroke-width:1.5"/><line x1="${P0.l}" x2="${P0.l}" y1="${P0.t - 6}" y2="${H - P0.b}" style="stroke:var(--tx2);stroke-width:1.5"/>`;
  g += `<text x="${(P0.l + W - P0.r) / 2}" y="${H - 8}" text-anchor="middle" style="fill:var(--tx2);font-size:18px">抽血日期（月/日，依實際間隔）</text>`;
  g += `<text transform="translate(18 ${(P0.t + H - P0.b) / 2}) rotate(-90)" text-anchor="middle" style="fill:var(--tx2);font-size:18px">${cEsc(r[0])}</text>`;
  if (num.length > 1) g += `<polyline fill="none" style="stroke:var(--s1);stroke-width:2.5;stroke-linejoin:round" points="${num.map((p) => `${xs(p.t).toFixed(1)},${ys(p.v).toFixed(1)}`).join(' ')}"/>`;
  for (const p of num) {
    const c = p.f === 'H' || p.f === '!' ? 'var(--hi)' : p.f === 'L' ? 'var(--lo)' : 'var(--s1)';
    g += `<circle cx="${xs(p.t).toFixed(1)}" cy="${ys(p.v).toFixed(1)}" r="5.5" style="fill:${c};stroke:var(--bg);stroke-width:1.5"/><text x="${xs(p.t).toFixed(1)}" y="${(ys(p.v) - 11).toFixed(1)}" text-anchor="middle" style="fill:${c};font-size:16px;font-weight:700;font-variant-numeric:tabular-nums">${cEsc(p.raw)}</text>`;
  }
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${cEsc(r[0])}趨勢圖" style="width:100%;height:auto;max-height:60vh;display:block">${g}</svg>${list}`;
}
/* 生命徵象放大圖的橫軸縮放／平移：按鈕、滑鼠滾輪、雙指縮放、單指／滑鼠拖曳；每次操作就用新的檢視範圍重畫 */
function wireVzZoom(ov, card, key, narrow, C) {
  const box = ov.querySelector('.vzbox'); if (!box) return;
  const G = VZG(narrow); const minSpan = Math.min(C, 20);
  let view = vzClamp(C, 0, C);
  const setView = (a, b) => { view = vzClamp(C, a, b); box.innerHTML = vitalZoomSvg(card, key, narrow, view); };
  const zoomAt = (f, u) => { const span = view.v1 - view.v0; const ns = Math.min(C, Math.max(minSpan, span / f)); const anchor = view.v0 + u * span; setView(anchor - u * ns, anchor - u * ns + ns); };
  const uOf = (cx) => { const r = box.getBoundingClientRect(); const x = ((cx - r.left) / Math.max(1, r.width)) * G.W; return Math.max(0, Math.min(1, (x - G.l) / (G.W - G.l - G.r))); };
  const panBy = (fr) => { const span = view.v1 - view.v0; setView(view.v0 + span * fr, view.v1 + span * fr); };
  ov.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-vzb]'); if (!b) return;
    const k = b.getAttribute('data-vzb');
    if (k === 'a') setView(0, C); else if (k === 'i') zoomAt(1.8, 0.5); else if (k === 'o') zoomAt(1 / 1.8, 0.5); else if (k === 'l') panBy(-0.4); else if (k === 'r') panBy(0.4);
  });
  box.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) panBy(e.deltaX > 0 ? 0.15 : -0.15); else zoomAt(e.deltaY < 0 ? 1.25 : 0.8, uOf(e.clientX));
  }, { passive: false });
  const ptrs = new Map(); let g0 = null;
  const base = () => {
    const a = [...ptrs.values()]; const span = view.v1 - view.v0;
    if (a.length === 1) g0 = { mode: 'pan', x: a[0], v0: view.v0, span };
    else if (a.length >= 2) { const u = uOf((a[0] + a[1]) / 2); g0 = { mode: 'pinch', d: Math.max(8, Math.abs(a[0] - a[1])), span, u, anchor: view.v0 + u * span }; }
    else g0 = null;
  };
  box.addEventListener('pointerdown', (e) => { ptrs.set(e.pointerId, e.clientX); try { box.setPointerCapture(e.pointerId); } catch (err) { /* 沒關係 */ } base(); });
  box.addEventListener('pointermove', (e) => {
    if (!ptrs.has(e.pointerId) || !g0) return;
    ptrs.set(e.pointerId, e.clientX);
    const a = [...ptrs.values()];
    if (g0.mode === 'pan' && a.length === 1) {
      const r = box.getBoundingClientRect(); const per = g0.span / Math.max(1, (r.width * (G.W - G.l - G.r)) / G.W);
      setView(g0.v0 - (a[0] - g0.x) * per, g0.v0 - (a[0] - g0.x) * per + g0.span);
    } else if (g0.mode === 'pinch' && a.length >= 2) {
      const ns = Math.min(C, Math.max(minSpan, g0.span / (Math.max(8, Math.abs(a[0] - a[1])) / g0.d)));
      setView(g0.anchor - g0.u * ns, g0.anchor - g0.u * ns + ns);
    }
  });
  const up = (e) => { ptrs.delete(e.pointerId); base(); };
  box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
}
/* 在 root 底下，點「.cell[data-vz]」就開放大圖（蓋滿畫面，點空白處或「關閉」關掉）。重複呼叫同一個 root 只會綁一次 */
function bindVitalZoom(root, getCard) {
  if (!root || root.__vz) return;
  root.__vz = 1;
  const open = (cell) => {
    const card = getCard();
    const key = cell && (cell.getAttribute('data-vz') || cell.getAttribute('data-lz'));
    if (!card || !key) return;
    const isLab = cell.hasAttribute('data-lz');
    const narrow = typeof innerWidth === 'number' && innerWidth < 600;
    let title; let body; let wireNow = 0;
    if (isLab) {
      const [ti, ri] = key.split('.').map(Number);
      const tb = (card.labs || [])[ti]; const r = tb && tb.r[ri];
      title = `${card.a} · ${r ? r[0] : ''}${tb ? '（' + tb.n + '）' : ''}`;
      body = labZoomSvg(card, ti, ri, narrow);
    } else {
      const d = VZ[key];
      title = `${card.a} · ${d ? d.label : ''}（過去 3 天）`;
      const vm = vzModel(card, key);
      const bs = 'font:inherit;border:1px solid var(--ln);background:var(--bg2);color:var(--tx);border-radius:10px;padding:4px 12px;min-width:40px';
      body = vm && vm.C > 20.5
        ? `<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:6px 0"><button type="button" data-vzb="l" style="${bs}" aria-label="往前">◀</button><button type="button" data-vzb="o" style="${bs}" aria-label="縮小">－</button><button type="button" data-vzb="i" style="${bs}" aria-label="放大">＋</button><button type="button" data-vzb="r" style="${bs}" aria-label="往後">▶</button><button type="button" data-vzb="a" style="${bs}">全部</button><span class="sub">雙指／滾輪縮放，左右拖曳平移</span></div><div class="vzbox" style="touch-action:pan-y">${vitalZoomSvg(card, key, narrow)}</div>`
        : vitalZoomSvg(card, key, narrow);
      if (vm && vm.C > 20.5) wireNow = vm.C;
    }
    const dark = typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme:dark)').matches;
    const ov = document.createElement('div');
    ov.className = 'hwc' + (cell.closest && cell.closest('.hwc.d') ? ' d' : cell.closest && cell.closest('.hwc.l') ? ' l' : dark ? ' d' : '');
    ov.style.cssText = 'position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:12px;font:15px/1.45 -apple-system,"PingFang TC","Noto Sans TC",sans-serif';
    ov.innerHTML = `<style>${CARD_CSS}</style><div style="background:var(--bg);color:var(--tx);border-radius:14px;padding:10px 12px;width:min(100%,1000px);max-height:96vh;overflow:auto;box-shadow:0 8px 30px rgba(0,0,0,.5)"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b style="font-size:16px">${cEsc(title)}</b><button type="button" class="vzx" style="font:inherit;border:1px solid var(--ln);background:var(--bg2);color:var(--tx);border-radius:10px;padding:6px 14px">關閉</button></div>${body}</div>`;
    const close = () => { ov.remove(); document.removeEventListener('keydown', onKey, true); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    ov.addEventListener('click', (e) => { if (e.target === ov || (e.target.closest && e.target.closest('.vzx'))) close(); });
    document.addEventListener('keydown', onKey, true);
    (document.body || document.documentElement).appendChild(ov);
    if (wireNow) wireVzZoom(ov, card, key, narrow, wireNow);
  };
  const SELZ = '.cell[data-vz],tr[data-lz]';
  root.addEventListener('click', (e) => { const c = e.target.closest && e.target.closest(SELZ); if (c && root.contains(c)) open(c); });
  root.addEventListener('keydown', (e) => { if (e.key !== 'Enter' && e.key !== ' ') return; const c = e.target.closest && e.target.closest(SELZ); if (c) { e.preventDefault(); open(c); } });
}
const card_ts_ref = { v: 0 };
/* 舊資料（整段壓成一行、用 " > " 分項）的補救排版；手機頁沒有 common.js，所以在這裡自帶一份 */
function fmtReportTextC(t) {
  t = String(t == null ? '' : t);
  if (t.includes('\n') || !/\s>\s/.test(t)) return t;
  return '• ' + t.split(/\s+>\s+/).map((x) => x.trim()).filter(Boolean).join('\n• ');
}

/* 報告內文：連續的「| a | b |」行畫成表格，其餘照文字（跳脫） */
function reportHTML(t) {
  const lines = String(fmtReportTextC(t)).split('\n');
  const out = [];
  for (let i = 0; i < lines.length;) {
    if (/^\|.*\|$/.test(lines[i]) && i + 1 < lines.length && /^\|[-| ]+\|$/.test(lines[i + 1])) {
      const cells = (l) => l.replace(/^\s*\|/, '').replace(/\|\s*$/, '').split('|').map((x) => x.trim()); // 儲存格內容不會有「|」（產生時已換成「/」）；連續空格被壓縮時也不會錯位
      let h = '<table style="margin:4px 0"><tr>' + cells(lines[i]).map((x) => `<th>${cEsc(x)}</th>`).join('') + '</tr>';
      i += 2;
      while (i < lines.length && /^\|.*\|$/.test(lines[i])) { h += '<tr>' + cells(lines[i]).map((x) => `<td>${cEsc(x)}</td>`).join('') + '</tr>'; i++; }
      out.push(h + '</table>');
    } else { out.push(cEsc(lines[i])); i++; }
  }
  return out.join('\n').replace(/<\/table>\n/g, '</table>');
}

/* ===== 版面：區塊順序、顯示與否、主題色（手機／平板的「設定 → 面板」）；layout 沒給＝預設 ===== */
const CARD_SECS = [['hw', '身高體重'], ['hn', '住院註記提示'], ['al', '過敏'], ['dx', '住院診斷'], ['ad_cc', '主訴（入院）'], ['ad_pi', '現在疾病（入院）'], ['ad_ph', '過去病史（入院）'], ['ad_im', '臆斷（入院）'], ['vit', '生命徵象'], ['lab', '檢驗'], ['med', '目前使用中藥品'], ['io', 'I/O、引流（NIS）'], ['ord', '檢查檢驗醫囑'], ['rd', '一般報告內文'], ['sg', '手術史'], ['dc', '出院病摘'], ['op', '門診紀錄'], ['nt', '病程紀錄'], ['er', '急診紀錄'], ['ex', '補充頁'], ['trt', '治療處置'], ['nur', '護理紀錄'], ['na', '護理入院評估']];
function normLayout(l) {
  l = l || {};
  const ids = CARD_SECS.map((x) => x[0]);
  const order = (Array.isArray(l.order) ? l.order : []).filter((x, i, a) => ids.includes(x) && a.indexOf(x) === i);
  for (const id of ids) if (!order.includes(id)) order.push(id); // 之後新增的區塊補在最後
  return { order, hide: (Array.isArray(l.hide) ? l.hide : []).filter((x) => ids.includes(x)), theme: ['l', 'd'].includes(l.theme) ? l.theme : 'auto', accent: l.accent || 'blue', nots: !!l.nots, fs: ['s', 'l'].includes(l.fs) ? l.fs : 'm' };
}

function renderCardHTML(card, layout) {
  card_ts_ref.v = card.ts;
  const lay = normLayout(layout);
  const h = [];
  const ACC = { blue: '#257de0', green: '#1e9e5a', purple: '#7a4fd6', orange: '#e07a1f', gray: '#6b7280' };
  const sty = [lay.accent !== 'blue' && ACC[lay.accent] ? `--s1:${ACC[lay.accent]}` : '', lay.fs === 'l' ? 'zoom:1.15' : lay.fs === 's' ? 'zoom:.92' : ''].filter(Boolean).join(';');
  h.push(`<div class="hwc${lay.theme === 'l' ? ' l' : lay.theme === 'd' ? ' d' : ''}"${sty ? ` style="${sty}"` : ''}><style>${CARD_CSS}</style>`);
  const parts = {};
  let cur = '_';
  const S = (id) => { cur = id; };
  const P = (x) => { (parts[cur] = parts[cur] || []).push(x); };
  h.push(`<div class="hd"><span><span class="bed">${cEsc(card.a)}</span>${card.ag ? ` <span class="sub">${cEsc(card.ag)}</span>` : ''}</span>${lay.nots ? '' : `<span class="sub">資料擷取於 ${cEsc(fmtMin(card.ts))}</span>`}</div>`);

  h.push('<div class="leg"><i style="color:var(--hi)">紅字</i>＝偏高　<i style="color:var(--lo)">綠字</i>＝偏低　<span class="tag">新</span>底色＝近 24 小時內開立／開始，或醫囑執行中</div>');
S('hw');
  if (card.hw) P(`<div class="sub" style="margin:4px 0">${cEsc([card.hw[0] != null && '身高 ' + card.hw[0] + ' cm', card.hw[1] != null && '體重 ' + card.hw[1] + ' kg', card.hw[2] != null && 'BMI ' + card.hw[2], card.hw[3] != null && 'BSA ' + card.hw[3]].filter(Boolean).join(' · '))}（${cEsc(card.hw[4] || '')}）</div>`);
S('hn');
  if (card.hn) P('<h2>住院註記提示</h2><div class="pre" style="padding-left:0">' + cEsc(card.hn) + '</div>');
S('al');
  if (card.al) { // 有擷取處置但沒有（藥物）過敏 → 只顯示「無」
    P('<h2>過敏</h2>' + (card.al.length ? card.al.map((a) => `<div class="allergy">${cEsc(a)}</div>`).join('') : '<div class="sub">無</div>'));
  }
S('dx');
  if (card.dx && card.dx.length) P('<h2>住院診斷</h2>' + card.dx.map((d) => `<div style="font-size:13px">${cEsc(d)}</div>`).join(''));

  // 住院病摘（入院紀錄）：主訴／現在疾病／過去病史／臆斷 分開，長的收起來點開看
  if (card.ad) {
    const adGet = (k) => ((card.ad.s || []).find((x) => x[0] === k) || [])[1] || '';
    const adHead = [card.ad.d && '入院 ' + card.ad.d, card.ad.dp].filter(Boolean).join(' · ');
    const adDet = (title, txt, note) => `<h2>${cEsc(title)}${adHead && title === '主訴（入院）' ? `<span class="sub" style="font-weight:400"> · ${cEsc(adHead)}</span>` : ''}</h2><details><summary>點開看（${txt.length} 字）${note ? cEsc(note) : ''}</summary><div class="pre" style="padding-left:0">${cEsc(txt)}</div></details>`;
    S('ad_cc'); if (adGet('主訴')) P(`<h2>主訴（入院）${adHead ? `<span class="sub" style="font-weight:400"> · ${cEsc(adHead)}</span>` : ''}</h2><div class="pre" style="padding-left:0">${cEsc(adGet('主訴'))}</div>`);
    S('ad_pi'); if (adGet('現在疾病')) P(adDet('現在疾病（入院）', adGet('現在疾病')));
    S('ad_ph'); if (adGet('過去病史')) P(adDet('過去病史（入院）', adGet('過去病史')));
    S('ad_im'); if (adGet('臆斷')) P(adDet('臆斷（入院；已略過與過去病史重複的行）', adGet('臆斷')));
    else if (card.ad.same) P('<h2>臆斷（入院）</h2><div class="empty">與過去病史相同，已省略</div>');
  }

S('vit');
  // 生命徵象
  P('<h2>生命徵象（過去 3 天）</h2>');
  const t = card.tpr || [];
  const s = card.spo2 || [];
  if (!t.length && !s.length) P('<div class="empty">尚未擷取</div>');
  else {
    P('<div class="vit">');
    if (t.length) {
      P(vitalCell('體溫', '°C', t, [1], null, 't1'));
      P(vitalCell('血壓', 'mmHg', t, [2, 3], null, 't23'));
      P(vitalCell('心跳', '/min', t, [4], null, 't4'));
      P(vitalCell('呼吸', '/min', t, [5], null, 't5'));
    }
    if (s.length) {
      P(vitalCell('SpO₂', '%', s, [1], null, 's1'));
    }
    P('</div>');
    if (card.o2) P(`<div class="sub" style="margin-top:4px">最近給氧／裝置：${cEsc(card.o2)}</div>`);
  }

S('lab');
  // 檢驗
  P('<h2>檢驗（最近幾次，右邊最新）</h2>');
  if (!card.labs || !card.labs.length) P('<div class="empty">尚未擷取</div>');
  else {
    card.labs.forEach((tb, ti) => {
      const k0 = Math.max(0, tb.d.length - 5); // 表格只顯示最近 5 次；放大圖用全部（雲端完整傳輸時會帶更多次）
      P(`<div class="sub" style="margin:6px 0 2px">${cEsc(tb.n)}</div><table><tr><th></th>${tb.d.slice(k0).map((d) => `<th>${cEsc(fmtDay(d))}</th>`).join('')}</tr>`);
      tb.r.forEach((r, ri) => {
        const fl = r[3] || '';
        P(`<tr data-lz="${ti}.${ri}" role="button" tabindex="0" class="lz"><td>${cEsc(r[0])}</td>${r[1].slice(k0).map((v, j) => {
          const i = j + k0;
          const f = fl[i] || '.';
          const cls = (i === r[1].length - 1 ? 'last ' : '') + (f === 'H' ? 'hi' : f === 'L' ? 'lo' : f === '!' ? 'ab' : '');
          return `<td class="${cls.trim()}">${cEsc(v == null ? '' : v)}${i === r[1].length - 1 ? cEsc(r[2] || '') : ''}</td>`;
        }).join('')}</tr>`);
      });
      P('</table>');
    });
  }

S('med');
  // 藥物
  P('<h2>目前使用中藥品</h2>');
  if (!card.meds) P('<div class="empty">尚未擷取</div>');
  else if (!card.meds.length) P('<div class="empty">沒有使用中的藥品</div>');
  else {
    const ab = card.meds.filter((m) => m[5]);
    const other = card.meds.filter((m) => !m[5]);
    if (ab.length) {
      P('<div class="sub">抗生素（依藥名比對，可能漏列）</div>');
      for (const m of ab) P(`<div class="med${m[6] ? ' new' : ''}"><span class="n">${m[6] ? '<span class="tag">新</span>' : ''}${cEsc(m[0])}<span class="chip">第 ${cEsc(m[4] || '?')} 天</span></span><span class="d">${cEsc([m[1], m[2], m[3]].filter(Boolean).join(' '))}</span></div>`);
    }
    if (other.length) {
      P(`<div class="sub" style="margin-top:6px">其他（${other.length}，D＝已用天數；「新」＝開始日是今天或昨天）</div>`);
      for (const m of other) P(`<div class="med${m[6] ? ' new' : ''}"><span class="n">${m[6] ? '<span class="tag">新</span>' : ''}${cEsc(m[0])}</span><span class="d">${cEsc([m[1], m[2], m[3]].filter(Boolean).join(' '))}${m[4] ? ' · D' + cEsc(m[4]) : ''}</span></div>`);
    }
  }

S('io');
  // I/O
  P('<h2>I/O、引流、體重（NIS）</h2>');
  if (!card.nis || !card.nis.r.length) P('<div class="empty">沒有資料</div>');
  else {
    P(`<div class="sub" style="margin-bottom:3px">引流明細：<b style="color:var(--tx)">${card.nis.dr ? '見下表' : '無'}</b></div>`);
    P(`<table><tr><th></th>${card.nis.d.map((d) => `<th>${cEsc(d)}</th>`).join('')}</tr>`);
    for (const r of card.nis.r) P(`<tr><td>${cEsc(r[0])}</td>${r[1].map((v, i) => `<td class="${i === r[1].length - 1 ? 'last' : ''}">${cEsc(v)}</td>`).join('')}</tr>`);
    P('</table>');
  }

S('ord');
  // 待查
  P('<h2>檢查檢驗醫囑（底色＝執行中）</h2>');
  if (card.ord && card.ord.length) {
    P('<table>' + card.ord.map((o) => `<tr class="${o[3] ? 'new' : ''}"><td class="nw">${cEsc(o[0])}</td><td style="text-align:left">${o[3] ? '<span class="tag">新</span>' : ''}${cEsc(o[1])}</td><td class="nw">${cEsc(o[2])}</td></tr>`).join('') + '</table>');
  }
  if (!(card.ord && card.ord.length)) P('<div class="empty">沒有資料</div>');

  // 一般報告內文、手術紀錄、補充頁
S('rd');
  if (card.rd && card.rd.length) {
    P('<h2>一般報告內文（點開看）</h2>' + card.rd.map((r) => `<details><summary>${cEsc(r[0])} ${cEsc(r[1])}</summary><div class="pre">${reportHTML(r[2])}</div></details>`).join(''));
  }
S('sg');
  if (Array.isArray(card.sg) && card.sg.length) {
    P('<h2>手術史（點開看內容）</h2>' + card.sg.map((o) => {
      const rows = [['術前診斷', o.pre], ['術後診斷', o.post], ['麻醉方式', o.an], ['手術名稱', (o.nm || []).join('；')], ['ICD10', (o.ic || []).join('；')], ['人工關節', (o.jt || []).join('；')]].filter((r) => r[1]);
      const kv = rows.map((r) => `<div class="kv"><b>${cEsc(r[0])}</b>${cEsc(r[1])}</div>`).join('');
      const body = kv + (o.f ? `<div class="sub" style="margin-top:6px">手術發現暨程序</div><div class="pre" style="padding-left:0">${cEsc(o.f)}</div>` : '') || `<div class="empty">${o.nb === 'c' ? '沒有擷取內文（這筆超過內文只抓最近' + (o.mx ? ' ' + o.mx + ' ' : '幾') + '筆的上限，或不在設定的時間範圍）' : o.nb === 'f' ? '點開了但沒讀到內文（可能載入太慢，重抓一次）' : o.nb === 'e' ? 'HIS 這筆手術紀錄本身沒有內文' : '沒有內文'}</div>`;
      return `<details><summary>${cEsc(o.d)} ${cEsc(o.n)}${o.s ? `<span class="sub"> · 主刀 ${cEsc(o.s)}</span>` : ''}</summary><div style="padding:4px 0 6px 10px">${body}</div></details>`;
    }).join(''));
  } else if (typeof card.sg === 'string' && card.sg) P(`<h2>手術紀錄</h2><div class="pre" style="padding-left:0">${cEsc(card.sg)}</div>`);
  const blk = (t, body, sum) => `<details><summary>${cEsc(sum)}</summary><div style="padding:4px 0 6px 10px">${body}</div></details>`;
  const secs = (arr) => arr.map((x) => `<div class="sub" style="margin-top:6px">${cEsc(x[0])}</div><div class="pre" style="padding-left:0">${cEsc(x[1])}</div>`).join('');
S('dc');
  if (card.dc) P('<h2>出院病摘（' + ((card.dc.x || []).length ? '最近 ' + (card.dc.x.length + 1) + ' 次' : '最近一次') + '，點開看）</h2>' + blk('', secs(card.dc.s) || '<div class="empty">沒有內文</div>', `${card.dc.d || ''}${card.dc.n ? ` · 住院 ${card.dc.n} 天` : ''}${card.dc.dp ? ` · ${card.dc.dp}` : ''}`) + (card.dc.x || []).map((y) => blk('', secs(y[1]) || '<div class="empty">沒有內文</div>', '更早：' + y[0])).join(''));
S('op');
  if (card.op) {
    const o = card.op;
    const meds = (o.m || []).length ? '<div class="sub" style="margin-top:6px">門診用藥</div>' + o.m.map((m) => `<div class="med"><span class="n">${cEsc(m[0])}</span><span class="d">${cEsc([m[1], m[2], m[3] && m[3] + '天', m[4]].filter(Boolean).join(' · '))}</span></div>`).join('') : '';
    const ord = (o.o || []).length ? `<div class="sub" style="margin-top:6px">門診醫囑</div><div>${cEsc(o.o.join('、'))}</div>` : '';
    const hist = (o.h || []).length ? '<div class="sub">近一年門診（科別 · 次數 · 最近）</div>' + o.h.map((x) => `<div class="med"><span class="n">${cEsc(x[0])}</span><span class="d">${cEsc(x[1] + ' 次 · ' + x[2])}</span></div>`).join('') : '';
    const oth = (o.x || []).map((y) => blk('', (y[1] ? `<div class="sub">${cEsc(y[1])}</div>` : '') + secs(y[2] || []) + ((y[3] || []).length ? `<div class="sub" style="margin-top:6px">醫囑</div><div>${cEsc(y[3].join('、'))}</div>` : ''), '各科最新：' + y[0])).join('');
    P('<h2>門診紀錄（最近一次，點開看）</h2>' + hist + oth + blk('', (o.v ? `<div class="sub">${cEsc(o.v)}</div>` : '') + secs(o.s || []) + meds + ord, `${o.d || ''}${o.dp ? ' ' + o.dp : ''}`));
  }
S('nt');
  if (card.nt) P(`<h2>病程紀錄（${(card.nt.x || []).length ? `共 ${card.nt.x.length + 1} 篇，新到舊` : '最新一篇'}，點開看）</h2>` + blk('', secs(card.nt.s || []), `${card.nt.d || ''}${!(card.nt.x || []).length && card.nt.n > 1 ? ` · 共 ${card.nt.n} 篇（其餘在資料包）` : ''}`) + (card.nt.x || []).map((y) => blk('', secs(y[1] || []), y[0])).join(''));
S('er');
  if (card.er) P('<h2>急診紀錄（最近一次，點開看）</h2>' + blk('', secs(card.er.s || []) + (card.er.x ? `<div class="sub" style="margin-top:6px">理學檢查</div><div class="pre" style="padding-left:0">${cEsc(card.er.x)}</div>` : ''), card.er.d || '急診'));
S('ex');
  if (card.ex && card.ex.length) {
    P('<h2>補充頁</h2>' + card.ex.map((r) => `<details><summary>${cEsc(r[0])}</summary><div class="pre">${cEsc(r[1])}</div></details>`).join(''));
  }

S('trt');
  // 處置
  if (card.trt && card.trt.length) P('<h2>治療處置（開立時間）</h2>' + card.trt.map((x) => {
    const nw = x[2] != null && x[2] >= -24 * 60;
    return `<div class="med${nw ? ' new' : ''}"><span class="n">${nw ? '<span class="tag">新</span>' : ''}${cEsc(x[0])}${x[3] ? ` <span class="sub" style="overflow-wrap:anywhere">${cEsc(x[3])}</span>` : ''}</span><span class="d">${[x[2] != null ? cEsc(fmtMin(card.ts + x[2])) : '', cEsc(x[1])].filter(Boolean).join(' · ')}</span></div>`;
  }).join(''));

S('nur');
  // 護理紀錄
  P('<h2>護理紀錄（過去 24 小時）</h2>');
  if (!card.nur) P('<div class="empty">尚未擷取</div>');
  else if (!card.nur.length) P('<div class="empty">過去 24 小時沒有護理紀錄</div>');
  else P('<details class="nurd"><summary>點開看（' + card.nur.length + ' 則）</summary><div class="tl">' + card.nur.map((e) => `<div class="ev"><b>${cEsc(e[0] != null ? fmtMin(card.ts + e[0]) : '')}</b>${cEsc(e[1])}</div>`).join('') + '</div></details>');

S('na');
  if (Array.isArray(card.na)) { let ls = null; P('<h2>護理入院評估（NIS）</h2><details><summary>點開看（' + card.na.length + ' 項）</summary><table class="nat"><tbody>' + card.na.map((r) => { const f = r[0] !== ls; ls = r[0]; return (f ? '<tr class="nas"><td colspan="2">' + cEsc(r[0]) + '</td></tr>' : '') + '<tr><th>' + cEsc(r[1]) + '</th><td>' + cEsc(r[2]) + '</td></tr>'; }).join('') + '</tbody></table></details>'); }
  else if (card.na) P('<h2>護理入院評估（NIS）</h2><details><summary>點開看（' + card.na.length + ' 字）</summary><div class="pre">' + cEsc(card.na) + '</div></details>');

  for (const id of lay.order) if (!lay.hide.includes(id) && parts[id]) h.push(`<div class="sec" data-sec="${id}">${parts[id].join('')}</div>`);
  h.push('</div>');
  return h.join('');
}



/* ---- cloud-core ---- */
/* ===== 雲端中繼（Google Apps Script + Sheet）共用：加解密與協定。Sheet 上只放密文；腳本和手機頁共用 ===== */

const CLOUD_SALT = 'hwh-cloud-v1';
const CLOUD_ITER = 200000;
const CLOUD_KEEP_H = 8760; // 上傳時告訴雲端「留一年」＝實質上不自動刪（舊版 Apps Script 最多只認 72 小時，仍然相容）
const cEnc = (s) => new TextEncoder().encode(s);
const cHex = (u8) => Array.from(u8, (b) => b.toString(16).padStart(2, '0')).join('');

/* 由「你自己輸入的密碼」衍生：AES-GCM（加密）、HMAC（把床號變成看不出來的列代號）、通關碼 tok（窗口的門鎖，單向推得出，反推不回密碼） */
async function cloudKeys(pass) {
  if (!pass || String(pass).length < 8) throw new Error('密碼太短');
  const base = await crypto.subtle.importKey('raw', cEnc(String(pass)), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: cEnc(CLOUD_SALT), iterations: CLOUD_ITER }, base, 768));
  const aes = await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']);
  const mac = await crypto.subtle.importKey('raw', bits.slice(32), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return { aes, mac, tok: bytesToB64url(bits.slice(64, 82)) };
}
/* 列代號：c + 16 個十六進位字元；同一床號永遠同一代號（所以重複上傳是覆蓋，不是新增） */
async function cloudId(keys, alias) {
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', keys.mac, cEnc('id:' + alias)));
  return 'c' + cHex(sig.slice(0, 8));
}
async function cloudSeal(keys, card) {
  const id = await cloudId(keys, card.a);
  const comp = b64urlToBytes(await packCard(card));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: cEnc(id) }, keys.aes, comp));
  const out = new Uint8Array(12 + ct.length);
  out.set(iv);
  out.set(ct, 12);
  return { id, ct: bytesToB64url(out) };
}
async function cloudOpen(keys, row) {
  const u = b64urlToBytes(String(row.ct || ''));
  if (u.length < 29) throw new Error('密文太短');
  const comp = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12), additionalData: cEnc(String(row.id)) }, keys.aes, u.slice(12)));
  const card = await unpackCard(bytesToB64url(comp));
  if (!card || card.v !== 1 || !card.a) throw new Error('卡片格式不符');
  return card;
}

/* 手機設定字串（用 QR 帶網址和通關碼；密碼不放在裡面，要在手機上自己輸入）：HWCFG2.<base64url(JSON{u,t})> */
function cloudCfgEncode(c) { return 'HWCFG2.' + bytesToB64url(cEnc(JSON.stringify({ u: c.u, t: c.t }))); }
function cloudCfgDecode(s) {
  const m = /^HWCFG2\.([A-Za-z0-9_-]+)$/.exec(String(s || '').trim());
  if (!m) return null;
  try {
    const o = JSON.parse(new TextDecoder().decode(b64urlToBytes(m[1])));
    if (o && /^https:\/\//.test(o.u) && o.t) return { u: o.u, t: o.t };
  } catch (e) { /* 不是設定字串 */ }
  return null;
}

/* send(payload) → Promise<回應物件>；腳本用 GM_xmlhttpRequest，手機頁用 fetch，測試用假伺服器 */
async function cloudPut(cfg, keys, card, ttl, send) {
  const s = await cloudSeal(keys, card);
  if (s.ct.length > 48000) throw new Error('這張卡片太大（' + s.ct.length + ' 字），超過 Sheet 儲存格上限；請改用 QR');
  const r = await send({ t: cfg.t, op: 'put', id: s.id, ct: s.ct, ttl });
  if (!r || !r.ok) throw new Error('上傳失敗：' + ((r && r.err) || '無回應'));
  return { id: s.id, bytes: s.ct.length };
}
async function cloudRowBytes(keys, row) { // 解開一列 → 明文位元組
  const u = b64urlToBytes(String(row.ct || ''));
  if (u.length < 29) throw new Error('密文太短');
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12), additionalData: cEnc(String(row.id)) }, keys.aes, u.slice(12)));
}
const MEMO_MAGIC = 'HM1\n';
const isMemoBytes = (u) => u.length > 8 && u[0] === 0x48 && u[1] === 0x4d && u[2] === 0x31 && u[3] === 0x0a;
async function cloudPull(cfg, keys, send, since) { // since：只要比這個時間新的列（舊版窗口不認得，會回全部，照樣能用）
  const r = await send({ t: cfg.t, op: 'list', since: since || 0 });
  if (!r || !r.ok) throw new Error('讀取失敗：' + ((r && r.err) || '無回應'));
  const cards = []; const chunks = [];
  let bad = 0;
  for (const row of r.rows || []) {
    try {
      const u = await cloudRowBytes(keys, row);
      if (isMemoBytes(u)) { // 筆記（打字／手寫）：一份筆記可能拆成好幾列
        const nl = u.indexOf(0x0a, 4); const h = JSON.parse(new TextDecoder().decode(u.slice(4, nl)));
        if (h && h.k === 'm' && typeof h.a === 'string' && h.n >= 1 && h.n <= MEMO_MAX_PIECES && h.i >= 0 && h.i < h.n) chunks.push({ h, b: u.slice(nl + 1) }); else bad++;
        continue;
      }
      const card = await unpackCard(bytesToB64url(u));
      if (!card || card.v !== 1 || !card.a) throw new Error('卡片格式不符');
      cards.push(card);
    } catch (e) { bad++; }
  }
  return { cards, memos: await memoAssemble(chunks), bad, total: typeof r.n === 'number' ? r.n : (r.rows || []).length, now: typeof r.now === 'number' ? r.now : 0, incr: !!(since && typeof r.now === 'number') };
}
/* ----- 筆記同步：每位病人一份「筆記包」{ a, note:{html,ts}, ink:{strokes,marks,h,ts,cleared} }，壓縮、加密後切成 ≤ 28000 位元組的片段，各存一列 ----- */
const MEMO_MAX_PIECES = 20;
const MEMO_PIECE = 28000;
async function memoAssemble(chunks) {
  const groups = new Map();
  for (const c of chunks) { const k = c.h.a + '\n' + c.h.t; const g = groups.get(k) || { a: c.h.a, t: c.h.t, n: c.h.n, parts: new Map() }; g.parts.set(c.h.i, c.b); groups.set(k, g); }
  const best = {};
  for (const g of groups.values()) {
    if (g.parts.size !== g.n) continue; // 還沒傳完（或舊片段殘留）：不採用
    if (!best[g.a] || g.t > best[g.a].t) best[g.a] = g;
  }
  const out = {};
  for (const [a, g] of Object.entries(best)) {
    try {
      let len = 0; for (let i = 0; i < g.n; i++) len += g.parts.get(i).length;
      const all = new Uint8Array(len); let o = 0; for (let i = 0; i < g.n; i++) { all.set(g.parts.get(i), o); o += g.parts.get(i).length; }
      const m = await unpackCard(bytesToB64url(all));
      if (m && m.a === a) out[a] = { note: m.note || null, ink: m.ink || null, dr: m.dr || null, n: g.n, t: g.t };
    } catch (e) { /* 壞掉的就略過 */ }
  }
  return out;
}
async function memoId(keys, alias, i) {
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', keys.mac, cEnc('memo:' + alias + ':' + i)));
  return 'c' + cHex(sig.slice(0, 8));
}
/* 上傳一位病人的筆記包；prevN＝之前已知的片段數（變少時把多的片段刪掉）。回傳新的片段數 */
async function cloudPutMemo(cfg, keys, memo, ttl, send, prevN) {
  const all = b64urlToBytes(await packCard(memo));
  const n = Math.max(1, Math.ceil(all.length / MEMO_PIECE));
  if (n > MEMO_MAX_PIECES) throw new Error('這位病人的筆記太大，沒辦法同步（可以先清掉一些手寫）');
  const t = Date.now();
  for (let i = 0; i < n; i++) {
    const id = await memoId(keys, memo.a, i);
    const head = cEnc(MEMO_MAGIC + JSON.stringify({ k: 'm', a: memo.a, i, n, t }) + '\n');
    const piece = all.slice(i * MEMO_PIECE, (i + 1) * MEMO_PIECE);
    const pt = new Uint8Array(head.length + piece.length); pt.set(head); pt.set(piece, head.length);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: cEnc(id) }, keys.aes, pt));
    const out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12);
    const r = await send({ t: cfg.t, op: 'put', id, ct: bytesToB64url(out), ttl });
    if (!r || !r.ok) throw new Error('筆記上傳失敗：' + ((r && r.err) || '無回應'));
  }
  for (let i = n; i < (prevN || 0); i++) await send({ t: cfg.t, op: 'del', id: await memoId(keys, memo.a, i) });
  return n;
}
async function cloudDelMemo(cfg, keys, alias, n, send) {
  for (let i = 0; i < Math.max(1, n || 1); i++) {
    const r = await send({ t: cfg.t, op: 'del', id: await memoId(keys, alias, i) });
    if (!r || !r.ok) throw new Error('刪除失敗：' + ((r && r.err) || '無回應'));
  }
}
/* 刪掉這位病人在雲端的那一列（同一床號永遠同一列代號） */
async function cloudDel(cfg, keys, alias, send) {
  const r = await send({ t: cfg.t, op: 'del', id: await cloudId(keys, alias) });
  if (!r || !r.ok) throw new Error('刪除失敗：' + ((r && r.err) || '無回應'));
}
async function cloudClear(cfg, send) {
  const r = await send({ t: cfg.t, op: 'clear' });
  if (!r || !r.ok) throw new Error('清除失敗：' + ((r && r.err) || '無回應'));
}


/* ===== 電話簿：只輸入密碼，就能查回自己的 Google Sheet 窗口網址 =====
   電話簿是另一個 Apps Script＋Sheet，只放兩樣東西：「密碼推出的代號」和「用密碼加密後的網址」。看不到網址、也不能列出全部。
   代號與加密金鑰各用一次 PBKDF2（不同 salt），所以知道代號也推不出金鑰。 */
const DIR_URL_DEFAULT = 'https://script.google.com/macros/s/AKfycbwVBCu1fhfw3La8dFw1X8sfXa9NWdmd7tS2rqSOZfHHf4g0rATKMFUZPhFbaxv1_fEp-A/exec'; // 電話簿的 /exec 網址（已填好，使用者不用再貼）
const DIR_SALT_ID = 'hwh-dir-id-v1';
const DIR_SALT_KEY = 'hwh-dir-key-v1';
async function dirKeys(pass) {
  if (!pass || String(pass).length < 8) throw new Error('密碼太短');
  const base = await crypto.subtle.importKey('raw', cEnc(String(pass)), 'PBKDF2', false, ['deriveBits']);
  const idBits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: cEnc(DIR_SALT_ID), iterations: CLOUD_ITER }, base, 128));
  const keyBits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: cEnc(DIR_SALT_KEY), iterations: CLOUD_ITER }, base, 256));
  return { id: 'd' + cHex(idBits), aes: await crypto.subtle.importKey('raw', keyBits, 'AES-GCM', false, ['encrypt', 'decrypt']) };
}
async function dirSeal(keys, u) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: cEnc(keys.id) }, keys.aes, cEnc(JSON.stringify({ u }))));
  const out = new Uint8Array(12 + ct.length);
  out.set(iv); out.set(ct, 12);
  return bytesToB64url(out);
}
async function dirOpen(keys, ct) {
  const u8 = b64urlToBytes(String(ct || ''));
  if (u8.length < 29) throw new Error('電話簿內容不完整');
  const pt = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u8.slice(0, 12), additionalData: cEnc(keys.id) }, keys.aes, u8.slice(12)));
  const o = JSON.parse(new TextDecoder().decode(pt));
  if (!o || !/^https:\/\/script\.google\.com\/(a\/macros\/[^/]+\/|macros\/)s\/[\w-]+\/exec$/.test(String(o.u || ''))) throw new Error('電話簿內容格式不符');
  return { u: o.u };
}
/* send(payload) → Promise<回應>（同上：腳本用 GM_xmlhttpRequest，手機頁用 fetch） */
const DIR_DUP = '這組密碼已經有帳號在用了，請換一組不一樣的密碼。（如果是你自己的帳號要換 Sheet 網址：先按「註銷帳號」，再重新「儲存」。）';
const dirBusy = (r) => (r && r.err === 'busy' ? new Error('查詢太頻繁（為了防止有人亂猜密碼，電話簿暫時限速），請約 ' + Math.max(1, Math.ceil((+r.wait || 60) / 60)) + ' 分鐘後再試') : null);
async function dirRegister(send, pass, u) {
  const keys = await dirKeys(pass);
  const ct = await dirSeal(keys, u);
  // 先看這組密碼有沒有人用過：同一組密碼就是同一個帳號，兩個人用同一組會互相蓋掉對方的網址
  const g = await send({ op: 'get', id: keys.id });
  if (dirBusy(g)) throw dirBusy(g);
  if (g && g.ok) {
    let cur = ''; try { cur = (await dirOpen(keys, g.ct)).u; } catch (e) { cur = ''; }
    if (cur === u) return keys.id; // 已經存過同一個網址，不用動
    throw new Error(DIR_DUP);
  }
  if (!g || g.err !== 'not-found') throw new Error('儲存失敗：' + ((g && g.err) || '無回應'));
  // 新增（伺服器端只在「還沒有」時才寫入，避免兩人同時存同一組）；舊版電話簿沒有 add 時退回 reg
  let r = await send({ op: 'add', id: keys.id, ct });
  if (r && !r.ok && r.err === 'bad-op') r = await send({ op: 'reg', id: keys.id, ct });
  if (dirBusy(r)) throw dirBusy(r);
  if (r && !r.ok && r.err === 'exists') throw new Error(DIR_DUP);
  if (!r || !r.ok) throw new Error('儲存失敗：' + ((r && r.err) || '無回應'));
  return keys.id;
}
async function dirLookup(send, pass) {
  const keys = await dirKeys(pass);
  const r = await send({ op: 'get', id: keys.id });
  if (dirBusy(r)) throw dirBusy(r);
  if (!r || !r.ok) throw new Error(r && r.err === 'not-found' ? '找不到這組密碼的帳號（密碼打錯，或還沒在電腦上按過「儲存」）' : '查詢失敗：' + ((r && r.err) || '無回應'));
  try { return await dirOpen(keys, r.ct); } catch (e) { throw new Error('找到了但解不開（密碼不符）'); }
}
async function dirRemove(send, pass) {
  const keys = await dirKeys(pass);
  const r = await send({ op: 'del', id: keys.id });
  if (dirBusy(r)) throw dirBusy(r);
  if (!r || !r.ok) throw new Error('刪除失敗：' + ((r && r.err) || '無回應'));
}
/* 自己設定的密碼：至少 8 字，擋掉明顯太弱的（全數字、不同的字太少）。回傳問題說明，沒問題回傳空字串 */
function passIssue(v) {
  v = String(v || '');
  if (v.length < 8) return '密碼至少 8 字（建議用 3～4 個詞組成的句子，不要用生日或電話）';
  if (/^\d+$/.test(v)) return '密碼不能只有數字';
  if (new Set(Array.from(v)).size < 6) return '密碼太單調（不同的字太少）';
  if (/^(.{1,4})\1+$/su.test(v)) return '密碼不能是同一小段一直重複';
  return '';
}



/* ---- notes-core ---- */

/* 病歷草稿（Progress Note／Admission Note）：手機端打字、電腦端「帶入」HIS 欄位。
   手機端與電腦端共用這份欄位定義；欄位 name 全部抄自 HIS 真實頁面（只讀架構）。
   草稿資料：drafts[床號] = { prg:{ f:{欄位名:文字}, ts, filled }, adm:{…} }
   f 的 key 就是 HIS 欄位 name；勾選框（Solved1…5）存 '1'。 */

const NOTE_PRG_N = 5;
const NOTE_ROS_NAMES = ['GENERAL', 'HEAD', 'EYES', 'EARS', 'NOSE', 'MOUTH', 'NECK', 'SKIN', 'RESPIRATORY', 'CARDIOVASCULAR', 'GASTROINTESTINAL', 'GENITOURINARY', 'ENDOCRINE', 'MUSCULOSKELETAL', 'HEMATOLOGY', 'NEUROLOGY', 'PSYCHOSOCIAL']; // item1001…1017（使用者提供的順序）
const NOTE_PE_NAMES = ['GENERAL', 'HEAD', 'EYES', 'EARS', 'NOSE', 'THROAT & MOUTH', 'NECK', 'SKIN', 'CHEST & LUNGS', 'HEART', 'ABDOMEN', 'BACK & SPINE', 'EXTREMITIES', 'NEUROLOGIC', 'DRE', 'PV+PR', 'SPECIAL']; // item1101…1117
const NOTE_ROS_LABELS = {}; NOTE_ROS_NAMES.forEach((x, i) => { NOTE_ROS_LABELS[1001 + i] = x; });
const NOTE_PE_LABELS = {}; NOTE_PE_NAMES.forEach((x, i) => { NOTE_PE_LABELS[1101 + i] = x; });
function noteRange(a, b) { const o = []; for (let i = a; i <= b; i++) o.push(i); return o; }

const NOTE_FORMS = {
  prg: {
    name: 'Progress Note', short: 'Progress', hint: 'POMR：每個 Problem 一組 Pr／S／O／A／P',
    groups: [{ t: '病情描述', open: true, f: [{ k: 'desc', l: 'Description（病情描述）', ty: 'area' }] }].concat(noteRange(1, NOTE_PRG_N).map((i) => ({
      t: 'Problem ' + i, open: false,
      f: [
        { k: 'q' + i, l: 'Pr（問題）', ty: 'line' },
        { k: 'Solved' + i, l: 'Solved', ty: 'chk' },
        { k: 's' + i, l: 'S', ty: 'area' },
        { k: 'o' + i, l: 'O', ty: 'area' },
        { k: 'a' + i, l: 'A', ty: 'area' },
        { k: 'p' + i, l: 'P', ty: 'area' },
      ],
    }))),
  },
  adm: {
    name: 'Admission Note', short: 'Admission', hint: '照 HIS 住院病歷欄位分段',
    groups: [
      { t: '主訴／現在疾病', open: true, f: [{ k: 'item02', l: '主訴', ty: 'area' }, { k: 'item03', l: '現在疾病', ty: 'area' }] },
      { t: '病史', f: [
        { k: 'item04', l: '過去病史', ty: 'area' }, { k: 'item16', l: '入院前用藥明細', ty: 'area' }, { k: 'item05', l: '個人習慣及過敏史', ty: 'area' },
        { k: 'item15', l: '母嬰周產期病史', ty: 'area' }, { k: 'item06', l: '家族病史', ty: 'area' }, { k: 'item07', l: '婦產病史', ty: 'area' },
        { k: 'item08', l: '精神病史', ty: 'area' }, { k: 'item09', l: '社會及工作史', ty: 'area' },
      ] },
      { t: 'Review of systems', f: noteRange(1001, 1017).map((n) => ({ k: 'item' + n, l: NOTE_ROS_LABELS[n], ty: 'area' })) },
      { t: '生命徵象／身體測量', f: [
        { k: 'adibt', l: '體溫 ℃', ty: 'num' }, { k: 'adipr', l: '脈搏 /min', ty: 'num' }, { k: 'adirr', l: '呼吸 /min', ty: 'num' },
        { k: 'adibph', l: '血壓 收縮', ty: 'num' }, { k: 'adibpl', l: '血壓 舒張', ty: 'num' },
        { k: 'aditall', l: '身高 cm', ty: 'num' }, { k: 'adiweigh', l: '體重 kg', ty: 'num' }, { k: 'adibmi', l: 'BMI', ty: 'num' }, { k: 'adiwaist', l: '腰圍 cm', ty: 'num' },
        { k: 'adiblood', l: '血型 / RH', ty: 'num' },
      ] },
      { t: 'Physical examination', f: noteRange(1101, 1117).map((n) => ({ k: 'item' + n, l: NOTE_PE_LABELS[n], ty: 'area' })) },
      { t: '影像及實驗室診斷', f: [{ k: 'item14', l: '影像及實驗室診斷', ty: 'area' }] },
      { t: '臆斷／計劃', f: [{ k: 'item12', l: '臆斷', ty: 'area' }, { k: 'item13', l: '計劃與目標', ty: 'area' }, { k: 'adiplan.othrmemo', l: '其他補充事項', ty: 'area' }] },
    ],
  },
};
const NOTE_TYPES = ['adm', 'prg'];
function noteFieldList(type) { const o = []; for (const g of NOTE_FORMS[type].groups) for (const f of g.f) o.push(f); return o; }
const noteFieldSet = (type) => new Set(noteFieldList(type).map((f) => f.k));

/* 草稿的乾淨版：只留認得的欄位、轉成字串；全空就回 null */
function noteDraftClean(type, d) {
  if (!NOTE_FORMS[type] || !d || typeof d !== 'object' || !d.f || typeof d.f !== 'object') return null;
  const ok = noteFieldSet(type); const f = {};
  for (const [k, v] of Object.entries(d.f)) if (ok.has(k) && v != null && String(v).trim() !== '') f[k] = String(v).slice(0, 12000);
  return { f, ts: +d.ts || 0, filled: +d.filled || 0, pre: d.pre ? 1 : 0 };
}
const noteDraftEmpty = (d) => !d || !d.f || !Object.keys(d.f).length;
const noteStamp = (d) => (d ? Math.max(+d.ts || 0, +d.filled || 0) : 0); // 這份草稿「最後動過」的時間（改內容或標記已帶入都算）
const noteDraftTs = (dr) => { let t = 0; if (dr) for (const k of NOTE_TYPES) t = Math.max(t, noteStamp(dr[k])); return t; };
const noteDraftsHas = (dr) => !!dr && NOTE_TYPES.some((k) => dr[k] && !noteDraftEmpty(dr[k]));


/* Admission 預設模板（第一版，使用者可在手機「模板」裡自己改；改過的存在那台裝置）。只放要填的提示，不預先寫「正常」的發現 */
// 計劃與目標最後固定接的 Holistic Health Care（照使用者提供的原文；HIS 顯示時的硬換行已接回同一行）
const NOTE_HOLISTIC = '[Holistic Health Care]\n全人: 病人對住院有些微焦慮，說明病情並給予心理支持\n全家: 對病人之家屬解釋病人病情並給予心理支持\n全程: 說明並安排住院之治療，給予衛教; 安排出院後可接軌之照顧，包括或居家照護轉介\n全隊: 諮詢營養師、社工師、職能治療師；提供病人跨專科跨團隊之照護\n全社區: 位病人尋求可利用之社區照護資源';
const NOTE_TPL_DEFAULT = {
  item02: '',
  item03: '',
  item04: '',
  item16: '',
  item05: 'Smoking: denied by the patient\nAlcohol: denied by the patient\nBetal nut: denied by the patient\nDrug allergy: denied by the patient\nFood allergy: denied by the patient\n\nTOCC history:\n 旅遊史(Travel): denied by the patient in recent two weeks\n 接觸史(Contact): denied by the patient in recent two weeks\n 群聚史(Cluster): denied by the patient in recent two weeks\n \n A.入院前14天內，病人有無：發燒、腹瀉、咳嗽、流鼻水等疑似感染症狀？\n No: __v__ ; Yes: ____ , if yes, please list sypmtoms:\n B.入院前14天內，同住家人有無：發燒、腹瀉、咳嗽、流鼻水等疑似感染症狀？\n No: __v_ ; Yes: ____ , if yes, please list sypmtoms:\n C.入院前1天內，家人(哥哥姐姐)的學校有無班上同學因為傳染病請假或班級停課之情形？\n No: __v__ ; Yes: ____, if yes, please list: Enterovirus/Influenza/ Chickenpox/Other:\n D.住院期間主要照顧者，目前有無：發燒、腹瀉、咳嗽、流鼻水等疑似感染症狀？\n No: __v__ ; Yes: ____ , if yes, please list sypmtoms:',
  item06: '',
  item09: 'Occupation: \nMarital status: \nLiving with: ',
  item1001: "no body weight loss, no body weight gain, no fatigue, no weakness, no fever, no poor appetite, no chills",
  item1002: "no trauma, no headache, no dizziness",
  item1003: "no glasses, no blurring",
  item1004: "no tinnitus, no otalgia, no otorrhea, no vertigo, no history of ear infections, no hearing impairment",
  item1005: "no epistaxis, no nasal obstruction, no sinus problems, no sense of smell loss, no rhinorrhea",
  item1006: "no bleeding gums, no voice change, no swallowing disturbance, no pain over the oral cavity and tongue, no ulcerations over buccal mucosa",
  item1007: "no pain over the neck, no neck stiffness",
  item1008: "no rashes, no pruritus, no bruising, no dryness, no itching, no hair loss, no skin cancer, no cyanosis, no atrophy, no bullae formation",
  item1009: "no chest pain, no sneezing, no dyspnea, no night sweats, no cough, no hemoptysis, no expectoration",
  item1010: "no intermittent claudication, no varicose vein, no history of MI (myocardial infarction), no orthopnea, no exertional dyspnea, no palpitation, no chest tightness, no coldness of limbs, no syncope, no fainting, no chest pain, no peripheral edema, no paroxysmal nocturnal dyspnea",
  item1011: "no dysphagia, no heart burn, no nausea, no acid regurgitation, no vomiting, no hematemesis, no indigestion, no diarrhea, no constipation, no melena, no clay-color stool, no hiccup, no difficult swallowing, no epigastric discomfort, no hemorrhoids, no intolerance for greasy food, no change of bowel habit, no abdominal pain, no tenesmus",
  item1012: "no venereal disease, no frequency, no dribbling, no urgency, no hesitancy, no dysuria, no hematuria, no polyuria, no nocturia, no incontinence, no discharge, no sterility, no persistent vaginal bleeding",
  item1013: "no polyuria, no polydipsia, no loss of body weight, no weight gain, no polyphagia, no hormone therapy, no loss of libido, no tremor, no heat intolerance, no abnormal growth, no growth retardation, no proptosis",
  item1014: "no trauma, no arthralgia, no twitching, no myalgia, no tenderness, no back pain, no morning joint stiffness, no numbness, no joint swelling, no muscle soreness",
  item1015: "no bleeding tendency, no gum bleeding, no anemia, no easy bruising",
  item1016: "no seizure, no syncope, no weakness, no mood swing, normal, no memory loss, no sleep disturbance, no paresthesia, no slurring speech, no emotional disturbance, no drug and alcohol problems",
  item1017: "no sleep disturbance, no mood swing, no abnormal speech, no abnormal behavior, no thought disturbance, no perception disturbance, no disorientation to time, place and person, no intellectual function disturbance, calculation is normal, no suicide problem, no drug or alcohol problem",
  item1101: "conscious, no bed-ridden",
  item1102: "no bony tenderness, no scar, no traumatic wound, no bleeding spots, no abnormal mass",
  item1103: "no ptosis, no swelling of eyelids, no icteric sclera, no pale conjunctiva",
  item1104: "no discharge, no wound",
  item1105: "normal",
  item1106: "no rhinorrhea, no carbuncle or mass, no ulceration, no hearing impairment, no cyanosis, tonsil: not injected",
  item1107: "no jugular vein engorgement, no Virchow's node, no tracheal deviation, no generalized lymph nodes enlargement",
  item1108: "no rashes, no petechiae, no ecchymosis, no icteric appearance",
  item1109: "inspection: symmetrical expansion, no deformity, no surgical scar, no using of accessory muscle, no spider angiomata, normal respiratory rhythm, no barrel chest, no gynecomastia\nauscultation: no crackles (fine rales), no coarse rales, no breathing sound decrease, no stridor, no wheezing, no rhonchi, no basal rales, no vocal fremitus\npalpation: no tenderness, no mass palpable, no crepitus, no tactile fremitus\npercussion: normal resonance",
  item1110: "inspection: visible apical impulse noted over 5th ICS at left lateral third of clavicular line\npalpation: no thrill, no heave, palpable apical impulse at 5th ICS at left midclavicular line\npercussion: normal heart size, dullness between 2nd to 5th ICS\nauscultation: regular heart beats, no ectopic beat, no click, no murmur, no accentuation of first heart sound, no gallop rhythm, no opening snap",
  item1111: "inspection: flat, no distension, no striae, no globular, no superficial vein engorgement, no scaphoid shape, no ecchymosis, no hernia, no operation scar\nauscultation: normoactive bowel sound, no succussion splash, no borborygmus, no increased bowel movement, no ileus\npercussion: no shifting dullness, no central tympanic, no knocking pain\npalpation: soft, no tenderness, no muscle guarding, no rebounding pain, no palpable mass",
  item1112: "no knocking pain over both CV angles, no kyphosis, no scoliosis",
  item1113: "upper: no clubbing fingers, no fine tremors, no joint deformity, no palmar erythema, no abnormal radial pulse, lower: no shin spots, no pitting edema, no erythema, no temperature difference, no varicose vein",
  item1114: "GCS: E4V5M6\ncranial nerves:\nI: smell: not performed\nII: vision: good, fundus: not check, visual field: intact\nIII, IV, VI: pupils: 3 / 3 mm, light reflex: + / +, EOM: intact, nystagmus(-)\ndiplopia(-), ptosis(-), accommodation: intact\nV: motor: intact, corneal reflex: intact\nVII: motor: intact\nVIII: hearing impairment(-), vestibular: normal\nIX, X: uvula position: middle position, swallowing: normal\nXI: sternomastoid: intact, upper trapezius: intact\nXII: tongue deviation: intact, atrophy(-), fasciculation(-)\nmuscle power: RUE(5) LUE(5) RLE(5) LLE(5)\nrigidity(-), spasticity(-), hypotonia(-), paratonia(-)\nfasciculation(-), tremors(-)\nsensory: intact pain / temperature / light touch / proprioception\nDTR: RUE(++) LUE(++) RLE(++) LLE(++)\nBabinski sign: -/-\ncoordination: abnormal gait(-), FNF intact",
  item1115: "not performed",
  item1116: "not performed",
  item1117: "not performed",
  item12: '',
  item13: '[Diagnostic plan]\n\n\n[Therapeutic plan]\n\n\n[Educational plan]\n\n\n[Measurable goal]\n\n\n' + NOTE_HOLISTIC,
};

/* ---- 把 AI 寫好的入院病摘（用【主訴】【現在疾病】… 標題分段）拆進對應欄位 ---- */
const NOTE_AI_SECS = [
  ['item02', /^(?:主訴|chief complaints?|cc)$/i], ['item03', /^(?:現在疾病|現病史|present illness|hpi|pi)$/i],
  ['item04', /^(?:過去病史|既往病史|past (?:medical )?history|pmh)$/i], ['item06', /^(?:家族病史|家族史|family history|fh)$/i],
  ['item09', /^(?:社會及工作史|社會史|社會與工作史|social(?: and occupational)? history|personal history)$/i],
  ['item12', /^(?:臆斷|診斷|impressions?|assessment|diagnos[ie]s)$/i], ['item13', /^(?:計劃與目標|計畫與目標|計劃|計畫|plans?(?: and goals?)?)$/i],
];
function noteParseAI(text) {
  const lines = String(text == null ? '' : text).replace(/\r/g, '').split('\n');
  const out = {}; let cur = null;
  const strict = lines.filter((l) => /^\s*【[^】]{1,40}】/.test(l) && NOTE_AI_SECS.some(([, re]) => re.test(l.replace(/^\s*【([^】]{1,40})】.*$/, '$1').trim()))).length >= 2; // 有【標題】就只認【標題】，避免內文裡的 plan: 之類被當成標題
  const find = (h) => { const t = h.replace(/[*#>_`【】\[\]()（）]/g, '').replace(/[:：]\s*$/, '').trim(); for (const [k, re] of NOTE_AI_SECS) if (re.test(t)) return k; return null; };
  for (const raw of lines) {
    if (strict) {
      const ms = /^\s*【([^】]{1,40})】\s*(.*)$/.exec(raw); const ks = ms && find(ms[1]);
      if (ks) { cur = ks; out[ks] = out[ks] || []; if (ms[2].trim()) out[ks].push(ms[2].trim()); } else if (cur) out[cur].push(raw.replace(/\s+$/, ''));
      continue;
    }
    const l = raw.replace(/^\s*(?:#{1,6}\s*|[-*]\s+(?=\*\*|【))/, '');
    let k = null, rest = null;
    const m1 = /^\s*(?:\*\*|【|\[)\s*([^\]】*:：]{1,40}?)\s*(?:\*\*|】|\])?\s*[:：]?\s*\*{0,2}\s*(.*)$/.exec(l);
    if (m1 && /^\s*(?:\*\*|【|\[|#)/.test(raw)) { k = find(m1[1]); if (k) rest = m1[2]; }
    if (!k) { const m2 = /^\s*(?:#{1,6}\s*)?([^:：]{1,40})[:：]\s*(.*)$/.exec(raw); if (m2) { const kk = find(m2[1]); if (kk) { k = kk; rest = m2[2]; } } }
    if (!k) { const kk = find(raw.replace(/^\s*#{1,6}\s*/, '')); if (kk && raw.trim().length <= 40) { k = kk; rest = ''; } }
    if (k) { cur = k; out[k] = out[k] || []; const rr = (rest || '').replace(/^[\s*]+/, '').replace(/\*+\s*$/, '').trim(); if (rr) out[k].push(rr); continue; }
    if (cur) out[cur].push(raw.replace(/\s+$/, ''));
  }
  const r = {};
  for (const [k, arr] of Object.entries(out)) { const t = arr.join('\n').replace(/^\n+|\n+$/g, '').replace(/\n{3,}/g, '\n\n'); if (t) r[k] = t; }
  if (r.item13 && !/\[Holistic Health Care\]/i.test(r.item13)) r.item13 += '\n\n' + NOTE_HOLISTIC; // 固定區塊由程式補上，AI 不用寫
  return r;
}
const NOTE_TPL_MAX = 5; // 使用者自訂的模板版本上限（內建預設另外算）
function noteTplGet(tpl) { // tpl＝{ list:[{id,name,f}], cur:id|null }；選了自己的版本就用它，否則用內建預設
  const t = tpl && Array.isArray(tpl.list) && tpl.cur ? tpl.list.find((x) => x && x.id === tpl.cur) : null;
  return t && t.f ? t.f : NOTE_TPL_DEFAULT;
}

/* ---- 床號：手機卡片的床號（A081-21）與 HIS 頁面（ward＝A081、床號＝" 21"）要一致 ---- */
function noteBedKey(ward, bed) {
  const w = String(ward == null ? '' : ward).trim().toUpperCase();
  const b = String(bed == null ? '' : bed).trim();
  if (!w || !b) return '';
  const n = /^\d+$/.test(b) ? String(parseInt(b, 10)) : b.toUpperCase();
  return w + '-' + n;
}
function noteBedOfAlias(alias) {
  const m = /^\s*(.+?)\s*-\s*([^-\s]+)\s*$/.exec(String(alias || ''));
  return m ? noteBedKey(m[1], m[2]) : '';
}

/* ---- 頁面辨識與取床號（電腦端；全部只讀） ---- */
function notePageKind(loc) {
  const p = loc.pathname || ''; const s = loc.search || '';
  if (/^\/prg\/prg\.cfm$/i.test(p) && /[?&]action=add(&|$)/i.test(s)) return 'prg';
  if (/^\/emr2\/adminote\/Admission\/?$/i.test(p) && /[?&]action=(?:edit|add)(&|$)/i.test(s)) return 'adm';
  return '';
}
function notePageBed(doc, type) {
  const v = (n) => { const e = doc.querySelector('[name="' + n + '"]'); if (!e) return ''; if (e.tagName === 'SELECT') return e.value || ''; return e.value || ''; };
  return type === 'prg' ? noteBedKey(v('ward'), v('bedno')) : noteBedKey(v('adiward'), v('adibed'));
}

/* ---- 帶入：只對「文字框／文字區／勾選框」設值並送出 input/change 事件；絕不點任何按鈕 ---- */
function noteSetValue(el, val) {
  const w = el.ownerDocument.defaultView;
  const proto = el.tagName === 'TEXTAREA' ? w.HTMLTextAreaElement.prototype : w.HTMLInputElement.prototype;
  const desc = Object.getOwnPropertyDescriptor(proto, 'value');
  if (desc && desc.set) desc.set.call(el, val); else el.value = val;
  el.dispatchEvent(new w.Event('input', { bubbles: true }));
  el.dispatchEvent(new w.Event('change', { bubbles: true }));
}
function noteFill(doc, type, draft, opts) {
  const o = Object.assign({ overwrite: false }, opts);
  const res = { filled: [], kept: [], missing: [], skipped: [] };
  const defs = new Map(noteFieldList(type).map((f) => [f.k, f]));
  for (const [k, val] of Object.entries((draft && draft.f) || {})) {
    const def = defs.get(k);
    if (!def || val == null || String(val).trim() === '') continue;
    const el = doc.querySelector('[name="' + k.replace(/"/g, '') + '"]');
    if (!el) { res.missing.push(k); continue; }
    if (el.disabled || el.readOnly) { res.skipped.push(k); continue; }
    if (def.ty === 'chk') {
      if (el.tagName !== 'INPUT' || el.type !== 'checkbox') { res.skipped.push(k); continue; }
      if (!el.checked) { el.checked = true; el.dispatchEvent(new (doc.defaultView.Event)('change', { bubbles: true })); }
      res.filled.push(k); continue;
    }
    if (!(el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && /^(text|number|tel|)$/i.test(el.type)))) { res.skipped.push(k); continue; }
    const cur = String(el.value || '');
    if (cur.trim() !== '' && cur.trim() !== String(val).trim() && !o.overwrite) { res.kept.push(k); continue; }
    noteSetValue(el, String(val));
    res.filled.push(k);
  }
  return res;
}

/* ---- 預填：用卡片已有的資料先放進草稿（只在草稿第一次建立時；使用者要自己核對） ---- */
function noteLastVitals(card) {
  const rows = (card && card.tpr) || []; const last = rows.length ? rows[rows.length - 1] : null;
  const sp = card && card.spo2 && card.spo2.length ? card.spo2[card.spo2.length - 1] : null;
  return { T: last ? last[1] : null, SBP: last ? last[2] : null, DBP: last ? last[3] : null, HR: last ? last[4] : null, RR: last ? last[5] : null, SpO2: sp ? sp[1] : null };
}
function noteVitalsText(card) {
  const v = noteLastVitals(card); const p = [];
  if (v.T != null) p.push('BT ' + v.T); if (v.HR != null) p.push('HR ' + v.HR); if (v.RR != null) p.push('RR ' + v.RR);
  if (v.SBP != null && v.DBP != null) p.push('BP ' + v.SBP + '/' + v.DBP); if (v.SpO2 != null) p.push('SpO2 ' + v.SpO2 + '%');
  return p.join(', ');
}
function noteLabsText(card, perTable) {
  const out = [];
  for (const t of (card && card.labs) || []) {
    const bits = [];
    for (const r of t.r || []) { const vals = r[1] || []; const v = vals.length ? vals[vals.length - 1] : ''; if (v !== '' && v != null) bits.push(r[0] + ' ' + v); }
    if (bits.length) out.push(String(t.n).replace(/^\(累積\)/, '') + ': ' + bits.slice(0, perTable || 12).join(', '));
  }
  return out.join('\n');
}
/* 最近一篇病程（卡片 nt）：S／A／P 與病情描述帶入今天的 Progress（O 不抄舊的，用最新生命徵象與檢驗） */
function noteYesterday(card) {
  const nt = card && card.nt; if (!nt || !Array.isArray(nt.s)) return null;
  const m = {}; for (const x of nt.s) if (x && x[0]) m[x[0]] = x[1];
  const r = { d: String(nt.d || ''), desc: m['病情描述'] || '', s: m['主觀資料'] || '', a: m['診斷'] || '', p: m['治療計畫'] || '' };
  return r.desc || r.s || r.a || r.p ? r : null;
}
/* 新草稿的起始內容：Admission＝模板＋卡片資料；Progress＝最近一篇病程＋卡片資料 */
function noteStartF(type, card, tpl) {
  const pre = notePrefill(type, card); const f = {};
  if (type === 'adm') {
    for (const [k, v] of Object.entries(tpl || {})) if (v && String(v).trim()) f[k] = v;
    for (const [k, v] of Object.entries(pre)) {
      if (k === 'item05' && f[k] && /^Drug allergy:.*$/m.test(f[k])) { f[k] = f[k].replace(/^Drug allergy:.*$/m, 'Drug allergy: ' + v.replace(/^Allergy:\s*/, '')); continue; } // 卡片有過敏：直接改掉模板的「Drug allergy: denied…」那行
      f[k] = f[k] && !/^adi/.test(k) ? f[k] + '\n' + v : v; // 文字區：模板在前、卡片資料接後面；小格（體溫、血壓…）以卡片為準
    }
  } else Object.assign(f, pre);
  return f;
}
function notePrefill(type, card) {
  const f = {}; if (!card) return f;
  const vit = noteVitalsText(card); const labs = noteLabsText(card);
  if (type === 'prg') {
    const o = [vit && 'Vital signs: ' + vit, labs && 'Lab:\n' + labs].filter(Boolean).join('\n');
    if (o) f.o1 = o;
    const y = noteYesterday(card);
    if (y) { if (y.desc) f.desc = y.desc; if (y.s) f.s1 = y.s; if (y.a) f.a1 = y.a; if (y.p) f.p1 = y.p; }
  } else if (type === 'adm') {
    const v = noteLastVitals(card);
    if (v.T != null) f.adibt = String(v.T); if (v.HR != null) f.adipr = String(v.HR); if (v.RR != null) f.adirr = String(v.RR);
    if (v.SBP != null) f.adibph = String(v.SBP); if (v.DBP != null) f.adibpl = String(v.DBP);
    if (card.hw) { if (card.hw[0] != null) f.aditall = String(card.hw[0]); if (card.hw[1] != null) f.adiweigh = String(card.hw[1]); if (card.hw[2] != null) f.adibmi = String(card.hw[2]); }
    if (card.al && card.al.length) f.item05 = 'Allergy: ' + card.al.join('; ');
    if (labs) f.item14 = labs;
    if (card.dx && card.dx.length) f.item12 = '[Active]\n' + card.dx.map((d) => '#. ' + d).join('\n');
  }
  return f;
}


/* ---- card-build ---- */
/* ===== 把已擷取的資料模組整理成「卡片 JSON」（精簡、去識別化、準備壓縮進 QR） ===== */

const CARD_LABS = {
  CBC: ['WBC', 'HGB', 'HCT', 'PLT', 'SEG', 'LYM', 'BAND', 'INR(PT)', 'PT', 'APTT'],
  SMAC: ['NA', 'K', 'CL', 'CREA', 'eGFR(EPI)', 'BUN', 'CA', 'IP', 'UA', 'GLU', 'ALB', 'ALT', 'AST', 'BILIT', 'CRP', 'LDH'],
};
/* 依藥名比對常見抗生素（只用來標「第幾天」，不影響其他內容） */
const AB_RE = /cef|ceph|cillin|penem|bactam|floxacin|mycin|micin|cycline|vanco|teico|linezolid|colisti|metronidazole|flagyl|bactrim|sulfameth|tazocin|unasyn|augmentin|flomoxef|aztreonam|tigecycline|fosfomycin|rifampi|fluconazole|micafungin|caspofungin|voriconazole|acyclovir|ganciclovir/i;

const cNum = (x) => { if (typeof x === 'number') return Number.isFinite(x) ? x : null; return numFrom(x); };
const cMin = (d) => Math.round(d.getTime() / 60000);
/* 保留換行的截斷（cut 會把換行壓成空白）：每行內部空白壓成一個，行與行維持原樣 */
const cutNL = (s, n) => { s = String(s == null ? '' : s).split('\n').map((l) => l.replace(/[ \t\u00a0]+/g, ' ').trim()).filter(Boolean).join('\n'); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const cut = (s, n) => { s = norm(s); return s.length > n ? s.slice(0, n - 1) + '…' : s; };

/* opts.lim：內文長度上限的倍數。預設 1＝QR 傳輸用的精簡上限（QR 容量有限，過長的內文會截掉、尾巴有「…」）；
 * Infinity＝完整傳輸（雲端中繼用）：內文不截斷、報告內文與病程內文都全部帶上。 */
function buildCard(alias, M, now, opts) {
  now = now || new Date();
  M = M || {};
  const lim = opts && opts.lim > 0 ? opts.lim : 1;
  const L = (n) => (lim === Infinity ? Infinity : Math.round(n * lim)); // 字數上限
  const NN = (n) => (lim === Infinity ? 99 : Math.round(n * Math.min(lim, 4)));  // 件數上限
  const ts = cMin(now);
  const card = { v: 1, a: alias, ts };
  const off = (str) => { const d = parseDT(str, ''); return d ? cMin(d) - ts : null; };

  if (M.tpr && M.tpr.rows) {
    card.tpr = M.tpr.rows
      .map((r) => { const o = off(r.t); return o == null ? null : [o, cNum(r.T), cNum(r.SBP), cNum(r.DBP), cNum(r.HR), cNum(r.RR)]; })
      .filter((r) => r && r[0] >= -72 * 60 && r[0] <= 30)
      .slice(-80);
  }
  if (M.spo2 && M.spo2.rows) {
    const rows = M.spo2.rows;
    card.spo2 = rows
      .map((r) => { const o = off(r.t); return o == null ? null : [o, cNum(r.spo2)]; })
      .filter((r) => r && r[0] >= -72 * 60 && r[0] <= 30)
      .slice(-80);
    const l = rows[rows.length - 1];
    if (l) card.o2 = cut([/^[A-Za-z\/%]+$/.test(l.o2 || '') ? '' : l.o2, l.dev].filter(Boolean).join(' '), 30);
  }

  if (M.labs && M.labs.tables) {
    card.labs = [];
    for (const [name, tbl] of Object.entries(M.labs.tables)) {
      const key = Object.keys(CARD_LABS).find((k) => new RegExp(k, 'i').test(tbl.type || name));
      let idx = key ? CARD_LABS[key].map((c) => tbl.cols.indexOf(c)).filter((i) => i >= 0) : [];
      const rows = (tbl.rows || []).slice(-NN(5)); // QR 只帶最近 5 次；雲端完整傳輸多帶幾次，給檢驗趨勢圖用（表格仍只顯示最近 5 次）
      if (!idx.length) idx = tbl.cols.map((c, i) => i).filter((i) => tbl.cols[i] !== '日期' && rows.some((r) => cNum(r.vals[i]) != null)).slice(0, 12);
      const shown = rows.filter((r) => idx.some((i) => r.vals[i] !== '' && r.vals[i] !== '-'));
      idx = idx.filter((i) => shown.some((r) => r.vals[i] !== '' && r.vals[i] !== '-'));
      if (!shown.length || !idx.length) continue;
      const d = shown.map((r) => off(r.t)).map((o) => (o == null ? 0 : o) + ts);
      card.labs.push({
        n: cut(tbl.type || name, 14),
        d,
        r: idx.map((i) => {
          const vals = shown.map((r) => (r.vals[i] === '-' ? '' : r.vals[i]));
          const n = vals.length;
          const arrow = n > 1 && vals[n - 1] !== '' && vals[n - 2] !== '' ? trendArrow(vals[n - 2], vals[n - 1]) : '';
          // 每個數值一個字元：H 偏高、L 偏低、! 醫院標異常但不知方向、. 正常
          const flags = shown.map((r, k) => labDir(tbl.cols[i], vals[k], r.red ? r.red[i] : null) || '.').join('');
          return [tbl.cols[i], vals, arrow, flags];
        }),
      });
    }
  }

  if (M.meds && M.meds.items) {
    const today = new Date(now).setHours(0, 0, 0, 0);
    card.meds = M.meds.items.slice(0, 50).map((r) => {
      const d = r.start ? parseDT(r.start, '') : null;
      const used = d ? Math.max(1, Math.floor((today - new Date(d).setHours(0, 0, 0, 0)) / 86400000) + 1) : '';
      // 開始日只有日期沒有時間：開始日是今天或昨天都算「近 24 小時內」
      const isNew = d && today - new Date(d).setHours(0, 0, 0, 0) <= 86400000 ? 1 : 0;
      return [cut(r.name, 70), cut(r.dose, 16), cut(r.route, 10), cut(r.freq, 14), used, AB_RE.test(r.name || '') ? 1 : 0, isNew];
    });
  }

  if (M.nis && M.nis.days) {
    const today = fmtD(now);
    const dates = Object.keys(M.nis.days).filter((d) => d <= today).sort().slice(-4);
    const rows = (M.nis.order || [])
      .filter((k) => !/^-+$/.test(k.split('／').pop()))
      .map((k) => [k.split('／').join(' · '), dates.map((d) => (M.nis.days[d] && M.nis.days[d][k] != null ? String(M.nis.days[d][k]) : ''))])
      .filter((r) => r[1].some((x) => x))
      .slice(0, 16);
    card.nis = { d: dates.map((d) => d.slice(5)), r: rows, dr: hasDrain(M.nis, dates) ? 1 : 0 };
  }

  if (M.orders && M.orders.exams) {
    card.ord = M.orders.exams.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)).slice(0, 20)
      .map((r) => {
        const running = /執行中|進行中/.test(r.status || '') ? 1 : 0; // 只要狀態是執行中就標示
        return [cut((r.date || '').slice(5), 6), cut(r.name, 60), cut(r.status, 10), running];
      });
  }
  if (M.reports && M.reports.details && M.reports.details.length) {
    card.rd = M.reports.details.slice(0, NN(8)).map((d) => [cut((d.date || '').slice(5), 6), cut(d.name, 60), fmtReportText(d.text || '').slice(0, L(1800))]);
  }
  if (M.surgery && M.surgery.list) {
    // 手術史：每筆一個物件（短欄位名），內文欄位沒有資料就省略；手術發現暨程序整段保留
    card.sg = M.surgery.list.slice(0, 8).map((r) => {
      const o = { d: r.date, n: r.name };
      if (r.surgeon) o.s = r.surgeon;
      if (r.pre) o.pre = r.pre;
      if (r.post) o.post = r.post;
      if (r.anes) o.an = r.anes;
      const base = String(r.name || '').replace(/^\([^)]*\)\s*/, '');
      const nm = (r.names || []).filter((x) => x && x !== r.name && x !== base);
      if (nm.length) o.nm = nm;
      if (r.icd && r.icd.length) o.ic = r.icd;
      if (r.joint && r.joint.length) o.jt = r.joint;
      if (r.findings) o.f = r.findings;
      if (!(o.pre || o.post || o.an || o.nm || o.ic || o.jt || o.f)) { o.nb = r.nb || (r.parsed ? 'e' : 'c'); if (o.nb === 'c' && M.surgery.max) o.mx = M.surgery.max; } // 沒有內文的原因：c＝超過只抓最近幾筆／不在時間範圍、e＝HIS 那筆是空的、f＝沒讀到
      return o;
    });
  }
  if (M.discharge && M.discharge.sec) {
    const d = M.discharge;
    const DCN = { 出院診斷: L(800), 主訴: L(500), 病史: L(2000), 過去病史: L(1000), 住院治療經過: L(3500) };
    card.dc = { d: [d.admit, d.discharge].filter(Boolean).join(' ~ '), n: d.days || '', dp: cut(d.dept || '', 20), s: DC_SHOW.filter((k) => d.sec[k]).map((k) => [k, cutNL(d.sec[k], DCN[k])]), x: (d.others || []).slice(0, 4).map((y) => [[y.admit, y.discharge].filter(Boolean).join(' ~ ') + (y.days ? ` · 住院 ${y.days} 天` : '') + (y.dept ? ` · ${cut(y.dept, 20)}` : ''), DC_SHOW.filter((k) => y.sec && y.sec[k]).map((k) => [k, cutNL(y.sec[k], Math.min(DCN[k], L(1200)))])]) };
  }
  if (M.admission && M.admission.sec && !M.admission.skip) { // 住院病摘：主訴／現在疾病／過去病史／臆斷，分開顯示（臆斷已先去掉和過去病史重複的行）
    const a = M.admission;
    const AN = { 主訴: L(500), 現在疾病: L(4500), 過去病史: L(3000), 臆斷: L(2000) };
    card.ad = { d: a.admit || '', dp: cut(a.dept || '', 8), s: ['主訴', '現在疾病', '過去病史', '臆斷'].filter((k) => a.sec[k]).map((k) => [k, cutNL(a.sec[k], AN[k])]), same: a.impSame && !a.sec['臆斷'] ? 1 : 0 };
  }
  if (M.opd && M.opd.soap) {
    const o = M.opd;
    card.op = { d: o.date || '', dp: cut(o.dept || '', 20), h: (o.hist || []).slice(0, 12).map((x) => [cut(x.dept, 16), x.n, (x.last || '').slice(5)]), v: cut(o.vit || '', 120), s: ['S', 'O', 'A', 'P'].filter((k) => o.soap[k]).map((k) => [k, cutNL(o.soap[k], L(1500))]), m: (o.meds || []).slice(0, 12).map((m) => [cut(m.name, 50), cut(m.dose, 14), cut(m.route, 8), cut(m.days, 4), cut(m.freq, 10)]), o: (o.orders || []).slice(0, 10).map((x) => cut(x, 40)), x: (o.others || []).slice(0, 8).map((y) => [[y.date, y.dept].filter(Boolean).join(' '), cut(y.vit || '', 120), ['S', 'O', 'A', 'P'].filter((k) => y.soap && y.soap[k]).map((k) => [k, cutNL(y.soap[k], L(700))]), (y.orders || []).slice(0, 8).map((z) => cut(z, 40))]) };
  }
  if (M.er && M.er.sec) {
    const e = M.er;
    card.er = { d: e.date || '', s: Object.keys(e.sec).map((k) => [k, cutNL(e.sec[k], L(1200))]), x: cut(e.exam || '', L(1000)) };
  }
  if (M.extra && M.extra.pages && M.extra.pages.length) {
    card.ex = M.extra.pages.slice(0, 3).map((p) => [cut(p.label, 16), (p.text || '').slice(0, L(1200))]);
  }
  if (M.hw && M.hw.rows && M.hw.rows.length) { const r = M.hw.rows[M.hw.rows.length - 1]; card.hw = [cNum(r.h), cNum(r.w), cNum(r.bmi), cNum(r.bsa), (r.t || '').slice(0, 10)]; }
  if (M.hint && M.hint.text) card.hn = cutNL(M.hint.text, L(1500));
  if (M.admit && M.admit.dept) card.dp = cut(M.admit.dept, 8); // 住院科別
  if (M.admit && M.admit.age) card.ag = cut(M.admit.age, 6); // 年齡（如 52歲）
  if (M.treat) {
    card.dx = (M.treat.diagnoses || []).slice(0, 12).map((x) => cut(x, 300));
    card.al = realAllergies(M.treat.allergies).slice(0, 8).map((x) => cut(x, 200)); // 全部是「無／NKDA」這類沒有資訊的列就是空陣列，卡片不顯示過敏
    // 治療處置：[名稱, 頻次或狀態, 開立（生效／建立）距擷取的分鐘數（沒有就 null）]
    card.trt = (M.treat.items || []).map((r) => [cut(r.name, 80), cut(r.freq || (/進行中/.test(r.status || '') ? '' : r.status) || '', 16), off(r.date), cut(r.note || '', L(220))])
      .sort((a, b) => (b[2] == null ? -1e9 : b[2]) - (a[2] == null ? -1e9 : a[2])).slice(0, 14);
  }
  if (M.notes && M.notes.bodies && M.notes.bodies.length) { // QR：只放最新一篇、每段截斷；完整傳輸：收集到的全部病程（新到舊）、每段完整
    const NS = ['病情描述', '主觀資料', '客觀資料', '診斷', '治療計畫'];
    const secOf = (b) => NS.concat(Object.keys(b.sec).filter((k) => !NS.includes(k))).filter((k) => b.sec[k]).map((k) => [k, cutNL(b.sec[k], L(1000))]);
    const b = M.notes.bodies[0];
    card.nt = { d: b.dt, n: M.notes.bodies.length, s: NS.filter((k) => b.sec[k]).map((k) => [k, cutNL(b.sec[k], L(1000))]) };
    if (lim === Infinity && M.notes.bodies.length > 1) card.nt.x = M.notes.bodies.slice(1, 40).map((y) => [y.dt, secOf(y)]);
  }
  if (M.nurseAdm && M.nurseAdm.rows && M.nurseAdm.rows.length) card.na = M.nurseAdm.rows.slice(0, 80).map((r) => [String(r[0]).slice(0, 20), String(r[1]).slice(0, 40), String(r[2]).slice(0, L(600))]);
  else if (M.nurseAdm && M.nurseAdm.text) card.na = cutNL(M.nurseAdm.text, L(3000));
  if (M.nursing && M.nursing.records) {
    card.nur = M.nursing.records
      .map((r) => ({ o: off(r.time), c: cutNL(r.content, L(600)) }))
      .filter((r) => r.o != null && r.c)
      .sort((a, b) => b.o - a.o)
      .slice(0, NN(16))
      .map((r) => [r.o, r.c]);
  }
  return card;
}



/* ---- transfer ---- */
/* ===== 卡片畫面與 QR 傳到手機（需要瀏覽器 DOM；資料只在這台電腦的畫面上顯示） ===== */

const HWH_OV_CSS = `
:host{all:initial}
.box{position:fixed;display:flex;flex-direction:column;box-sizing:border-box;overflow:hidden;min-width:300px;min-height:200px;max-width:96vw;max-height:96vh;
 background:var(--bg);color:var(--tx);border:1px solid var(--ln);border-radius:10px;box-shadow:0 8px 30px rgba(0,0,0,.45);pointer-events:auto;font:14px/1.5 -apple-system,"Microsoft JhengHei","PingFang TC",sans-serif}
.hd2{display:flex;align-items:center;gap:6px;padding:6px 10px;border-bottom:1px solid var(--ln);background:var(--bg2);cursor:move;user-select:none;font-weight:600}
.hd2 .t{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bd{flex:1;min-height:0;overflow:auto;padding:10px 12px;background:var(--bg);color:var(--tx)}
button,select{font:inherit;font-size:12px;color:var(--tx);background:var(--bg);border:1px solid var(--ln);border-radius:6px;padding:2px 8px;cursor:pointer}
.rz{position:absolute;z-index:3;background:transparent}
.rz.e{right:0;top:8px;bottom:14px;width:8px;cursor:ew-resize}
.rz.w{left:0;top:8px;bottom:14px;width:8px;cursor:ew-resize}
.rz.s{left:14px;right:14px;bottom:0;height:8px;cursor:ns-resize}
.rz.se{right:0;bottom:0;width:16px;height:16px;cursor:nwse-resize;background:linear-gradient(135deg,transparent 0 55%,var(--tx2) 55% 62%,transparent 62% 72%,var(--tx2) 72% 79%,transparent 79%)}
.rz.sw{left:0;bottom:0;width:16px;height:16px;cursor:nesw-resize}
input,textarea{font:inherit;font-size:12px;color:var(--tx);background:var(--bg2);border:1px solid var(--ln);border-radius:6px;padding:3px 6px;width:100%;box-sizing:border-box}
canvas{display:block;margin:0 auto;width:100%;max-width:520px;height:auto;image-rendering:pixelated;background:#fff}
`;

function hwhOverlay(title) {
  const old = document.getElementById('hwh-overlay');
  if (old) { if (old.__close) old.__close(); old.remove(); }
  const host = document.createElement('div');
  host.id = 'hwh-overlay';
  host.style.cssText = 'position:fixed;inset:0;z-index:2147483600;pointer-events:none;';
  const sh = host.attachShadow({ mode: 'open' });
  const st = document.createElement('style');
  st.textContent = CARD_CSS + HWH_OV_CSS;
  const box = document.createElement('div');
  box.className = 'box hwc';
  const head = document.createElement('div');
  head.className = 'hd2';
  const t = document.createElement('span');
  t.className = 't';
  t.textContent = title;
  const th = document.createElement('button');
  const x = document.createElement('button');
  x.textContent = '關閉';
  head.append(t, th, x);
  const body = document.createElement('div');
  body.className = 'bd';
  box.append(head, body);
  for (const d of ['e', 'w', 's', 'se', 'sw']) { const z = document.createElement('div'); z.className = 'rz ' + d; z.dataset.d = d; box.appendChild(z); }
  const wb = document.createElement('button');
  wb.textContent = '寬度';
  wb.title = '切換窄／中／寬（也可以拖視窗邊緣或右下角）';
  head.insertBefore(wb, th);
  sh.append(st, box);
  document.body.appendChild(host);

  // 亮／暗：自動（跟系統）→ 暗 → 亮；每個 .hwc 都要套，才不會被內層的系統配色蓋掉
  const THEMES = [['auto', '配色：自動'], ['d', '配色：暗'], ['l', '配色：亮']];
  const applyTheme = () => {
    const cur = GM_getValue('hwh:theme', 'auto');
    th.textContent = (THEMES.find((a) => a[0] === cur) || THEMES[0])[1];
    sh.querySelectorAll('.hwc').forEach((el) => { el.classList.remove('l', 'd'); if (cur !== 'auto') el.classList.add(cur); });
  };
  th.onclick = () => { const cur = GM_getValue('hwh:theme', 'auto'); GM_setValue('hwh:theme', THEMES[(THEMES.findIndex((a) => a[0] === cur) + 1) % 3][0]); applyTheme(); };

  // 位置與大小：可拖曳標題列移動、拖右下角調整大小；記住上次的設定
  const clamp = (g) => {
    g.w = Math.min(Math.max(g.w, 300), window.innerWidth - 8);
    g.h = Math.min(Math.max(g.h, 200), window.innerHeight - 8);
    g.l = Math.min(Math.max(g.l, 0), Math.max(0, window.innerWidth - g.w - 4));
    g.w = Math.min(g.w, window.innerWidth - g.l - 4);
    g.t = Math.min(Math.max(g.t, 0), window.innerHeight - 40);
    return g;
  };
  const dflt = { w: 480, h: Math.min(window.innerHeight - 40, 780), l: Math.max(8, window.innerWidth - 500), t: 16 };
  const place = (g) => { g = clamp(g); box.style.width = g.w + 'px'; box.style.height = g.h + 'px'; box.style.left = g.l + 'px'; box.style.top = g.t + 'px'; };
  const saved = GM_getValue('hwh:win', null);
  place(Object.assign({}, dflt, saved || {}));
  const geom = () => { const r = box.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), l: Math.round(r.left), t: Math.round(r.top) }; };
  const persist = () => GM_setValue('hwh:win', geom());
  let drag = null;
  head.addEventListener('mousedown', (e) => {
    if (e.target.tagName === 'BUTTON') return;
    const r = box.getBoundingClientRect();
    drag = { dx: e.clientX - r.left, dy: e.clientY - r.top };
    e.preventDefault();
  });
  const mm = (e) => { if (drag) place(Object.assign(geom(), { l: e.clientX - drag.dx, t: e.clientY - drag.dy })); };
  const mu = () => { if (drag) { drag = null; persist(); } };
  window.addEventListener('mousemove', mm, true);
  window.addEventListener('mouseup', mu, true);
  let rs = null;
  box.addEventListener('mousedown', (e) => {
    const d = e.target && e.target.dataset && e.target.dataset.d;
    if (!d || !e.target.classList.contains('rz')) return;
    rs = Object.assign({ d, x: e.clientX, y: e.clientY }, geom());
    e.preventDefault();
    e.stopPropagation();
  });
  const rm = (e) => {
    if (!rs) return;
    const dx = e.clientX - rs.x;
    const dy = e.clientY - rs.y;
    const g = { w: rs.w, h: rs.h, l: rs.l, t: rs.t };
    if (rs.d.includes('e')) g.w = rs.w + dx;
    if (rs.d.includes('w')) { g.w = rs.w - dx; g.l = rs.l + dx; }
    if (rs.d.includes('s')) g.h = rs.h + dy;
    if (g.w < 300) { if (rs.d.includes('w')) g.l -= 300 - g.w; g.w = 300; }
    place(g);
  };
  const ru = () => { if (rs) { rs = null; persist(); } };
  window.addEventListener('mousemove', rm, true);
  window.addEventListener('mouseup', ru, true);
  const widths = [380, 560, 820];
  wb.onclick = () => {
    const g = geom();
    const next = widths.find((w) => w > g.w + 20) || widths[0];
    place(Object.assign(g, { w: next, l: Math.min(g.l, window.innerWidth - next - 8) }));
    persist();
  };
  let rt = null;
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(persist, 400); }) : null;
  if (ro) ro.observe(box);

  const api = {
    root: host, body, applyTheme, onClose: null,
    close() {
      if (api.onClose) api.onClose();
      window.removeEventListener('mousemove', mm, true);
      window.removeEventListener('mouseup', mu, true);
      window.removeEventListener('mousemove', rm, true);
      window.removeEventListener('mouseup', ru, true);
      if (ro) ro.disconnect();
      host.remove();
    },
  };
  host.__close = () => { if (api.onClose) api.onClose(); window.removeEventListener('mousemove', mm, true); window.removeEventListener('mouseup', mu, true); window.removeEventListener('mousemove', rm, true); window.removeEventListener('mouseup', ru, true); if (ro) ro.disconnect(); };
  x.onclick = api.close;
  applyTheme();
  return api;
}

function showCardOverlay(alias) {
  const card = buildCard(alias, getData(alias).modules);
  const ov = hwhOverlay(`病人卡片 ${alias}（只在這台電腦的畫面）`);
  ov.body.innerHTML = renderCardHTML(card);
  bindVitalZoom(ov.body, () => card);
  ov.applyTheme();
  return card;
}

function drawQr(cv, text) {
  const qr = qrcode(0, 'L');
  qr.addData(text, 'Byte');
  qr.make();
  const n = qr.getModuleCount();
  const q = 4;
  const s = Math.max(2, Math.floor(cv.width / (n + 2 * q)));
  const size = (n + 2 * q) * s;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, cv.width, cv.height);
  const ox = Math.floor((cv.width - size) / 2);
  const oy = Math.floor((cv.height - size) / 2);
  ctx.fillStyle = '#000';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) ctx.fillRect(ox + (c + q) * s, oy + (r + q) * s, s, s);
  return (n - 17) / 4;
}

async function showQrOverlay(alias) {
  const card = buildCard(alias, getData(alias).modules);
  const b64 = await packCard(card);
  const ov = hwhOverlay(`傳到手機 ${alias}`);
  const info = document.createElement('div');
  info.style.cssText = 'font-size:13px;margin-bottom:6px;';
  const cv = document.createElement('canvas');
  cv.width = 520; cv.height = 520;
    const ctl = document.createElement('div');
  ctl.style.cssText = 'margin-top:8px;font-size:12px;';
  const mk = (label, opts, key, def) => {
    const l = document.createElement('label');
    l.style.marginRight = '10px';
    l.append(label + ' ');
    const s = document.createElement('select');
    for (const [v, t] of opts) { const o = document.createElement('option'); o.value = v; o.textContent = t; s.appendChild(o); }
    s.value = String(GM_getValue(key, def));
    l.appendChild(s);
    ctl.appendChild(l);
    return s;
  };
  const selMs = mk('切換速度', [[300, '快（0.3 秒）'], [500, '中（0.5 秒）'], [800, '慢（0.8 秒）'], [1200, '很慢（1.2 秒）']], 'hwh:qrMs', 500);
  const selSz = mk('每張大小', [[350, '小（掃得穩，張數多）'], [450, '中'], [600, '大（張數少，較難掃）']], 'hwh:qrSize', 450);
  const note = document.createElement('div');
  note.className = 'sub';
  note.style.cssText = 'margin-top:8px;';
  note.textContent = '用手機的「查房卡」按掃描，對準這個 QR，等進度滿。含臨床資料，請勿截圖或錄影；掃完請按關閉（5 分鐘後自動關閉）。';
  ov.body.append(info, cv, ctl, note);
  let frames = [];
  let i = 0;
  let timer = null;
  const start = () => {
    clearInterval(timer);
    const size = +selSz.value;
    GM_setValue('hwh:qrSize', size);
    GM_setValue('hwh:qrMs', +selMs.value);
    frames = toFrames(b64, size);
    i = 0;
    const step = () => {
      const ver = drawQr(cv, frames[i % frames.length]);
      info.textContent = `第 ${(i % frames.length) + 1} / ${frames.length} 張（QR version ${ver}）· 卡片 ${b64.length} 字`;
      i++;
    };
    step();
    timer = setInterval(step, +selMs.value);
  };
  selMs.onchange = start;
  selSz.onchange = start;
  start();
  const auto = setTimeout(() => ov.close(), 5 * 60 * 1000);
  ov.onClose = () => { clearInterval(timer); clearTimeout(auto); };
  return { frames: () => frames.length };
}


/* ---- cloud ---- */
/* ===== 傳到手機（Google Sheet 中繼）：腳本端設定、加密上傳。與 QR 傳輸並存，互不影響 ===== */

const CLOUD_GM = 'hwh:cloud';
const cloudCfg = () => Object.assign({ u: '', t: '', p: '', ttl: 12 }, GM_getValue(CLOUD_GM, {}));
const cloudSet = (patch) => GM_setValue(CLOUD_GM, Object.assign(cloudCfg(), patch));
const cloudReady = () => { const c = cloudCfg(); return !!(c.u && c.t && c.p); };
const gsUrlOk = (u) => /^https:\/\/script\.google\.com\/(a\/macros\/[^/]+\/|macros\/)s\/[\w-]+\/exec$/.test(String(u || '').trim());

/* GM_xmlhttpRequest 不受 HIS 頁面的 CSP 限制；首次使用 Tampermonkey 會跳「允許連線」 */
function gmRequest(opts) {
  return new Promise((resolve, reject) => {
    GM_xmlhttpRequest(Object.assign({
      timeout: 30000,
      onload: (r) => { try { resolve(JSON.parse(r.responseText)); } catch (e) { reject(new Error('回應不是 JSON（HTTP ' + r.status + '）：網址要是 /exec 結尾，部署時「誰可以存取」要選「所有人」')); } },
      onerror: () => reject(new Error('連不上 Google（網路被擋、網址錯誤，或 Tampermonkey 的連線被拒絕）')),
      ontimeout: () => reject(new Error('連線逾時')),
    }, opts));
  });
}
const gmSend = (cfg) => (payload) => gmRequest({ method: 'POST', url: cfg.u, data: JSON.stringify(payload), headers: { 'Content-Type': 'text/plain;charset=utf-8' } });

/* 電話簿（只輸入密碼就帶回窗口網址）。網址在程式碼裡填好就不用再貼 */
const dirUrl = () => String(GM_getValue('hwh:dirurl', '') || DIR_URL_DEFAULT || '').trim();
const dirSend = () => { const u = dirUrl(); if (!/^https:\/\/script\.google\.com\//.test(u)) throw new Error('還沒設定電話簿網址'); return (payload) => gmRequest({ method: 'POST', url: u, data: JSON.stringify(payload), headers: { 'Content-Type': 'text/plain;charset=utf-8' } }); };

/* 雲端傳輸＝完整傳輸（內文不截斷）。Sheet 一格有大小上限，真的太大時才依序放寬成 4 倍、2 倍、1 倍（＝QR 的精簡上限）的長度再試；回傳的 lim 不是 Infinity 就代表有縮短 */
async function cloudUpload(alias) {
  const c = cloudCfg();
  if (!cloudReady()) throw new Error('尚未設定雲端傳送');
  const keys = await cloudKeys(c.p);
  const mods = getData(alias).modules;
  let last = null;
  for (const lim of [Infinity, 4, 2, 1]) {
    try { const r = await cloudPut(c, keys, buildCard(alias, mods, new Date(), { lim }), CLOUD_KEEP_H, gmSend(c)); r.lim = lim; return r; } catch (e) { if (!/太大/.test(String(e && e.message))) throw e; last = e; }
  }
  throw last;
}
const cloudLimNote = (r) => (r && r.lim !== Infinity ? '（卡片太大，Sheet 一格放不下，部分長內文已縮短）' : '');

function showCloudOverlay(alias) {
  const ov = hwhOverlay('傳到手機（Google Sheet 中繼，加密）');
  const mk = (tag, css, text) => { const e = document.createElement(tag); if (css) e.style.cssText = css; if (text != null) e.textContent = text; return e; };
  const btn = (text, fn) => { const x = mk('button', 'margin:4px 6px 0 0;', text); x.onclick = fn; return x; };
  const stat = mk('div', 'margin:8px 0;font-size:13px;min-height:1.4em;');
  const say = (t, bad) => { stat.textContent = t; stat.style.color = bad ? 'var(--hi)' : 'var(--tx)'; };
  const sec = (t) => mk('div', 'margin:12px 0 4px;font-weight:600;', t);

  const intro = mk('div', 'font-size:12px;color:var(--tx2);', '卡片在這台電腦先用你的密碼加密，再放進你自己的 Google Sheet；Sheet 上只有看不懂的密文。手機輸入同一組密碼才解得開。不會自動刪除，要在手機上按「刪除這位病人」才會一併刪掉雲端那份。QR 傳輸不受影響。');

  // 1. 密碼（通關碼由密碼自動推出）
  const keyLine = mk('div', 'font-size:12px;margin-top:4px;');
  const pw = mk('input', '', '');
  pw.type = 'password'; pw.autocomplete = 'off'; pw.placeholder = '自己想一組密碼（至少 8 字，建議 3～4 個詞）';
  pw.value = cloudCfg().p;
  const code = mk('textarea', 'height:110px;font:11px/1.3 monospace;', '');
  code.readOnly = true;
  const refreshKey = () => {
    const c = cloudCfg();
    keyLine.textContent = c.t && c.p ? '密碼：已設定（只存在這台電腦的 Tampermonkey 與你的手機；忘記無法找回）' : '密碼：尚未設定';
    code.value = c.t ? APPS_SCRIPT_SRC.replace('__TOKEN__', c.t) : '（先完成步驟 1）';
  };
  const showPw = btn('顯示', () => { pw.type = pw.type === 'password' ? 'text' : 'password'; });
  const gen = btn('設定密碼', async () => {
    const v = pw.value;
    const issue = passIssue(v); if (issue) { say(issue, true); return; }
    const c0 = cloudCfg();
    if (c0.p && c0.p !== v && !confirm('更換密碼後：舊的 Apps Script 要重新貼、手機要重掃重輸入，雲端舊卡片也解不開（電話簿裡舊密碼的紀錄要的話請先按「註銷帳號」）。確定？')) { pw.value = c0.p; return; }
    try { say('計算中…'); const k = await cloudKeys(v); cloudSet({ p: v, t: k.tok }); refreshKey(); qrWrap.hidden = true; say('密碼已設定。通關碼已由密碼自動算好，請做步驟 2。'); } catch (e) { say(e.message, true); }
  });
  const copy = btn('複製 Apps Script 程式', () => { if (!cloudCfg().t) { say('請先設定密碼（步驟 1）', true); return; } GM_setClipboard(code.value); say('已複製。到 Google Sheet →「擴充功能 → Apps Script」，整段貼上取代原本內容，存檔後「部署 → 新增部署 → 網頁應用程式」：執行身分「我」、存取權「所有人」，複製 /exec 網址。'); });

  // 2. 網址
  const url = mk('input', '', '');
  url.placeholder = 'https://script.google.com/macros/s/…/exec';
  url.value = cloudCfg().u;
  url.onchange = () => { cloudSet({ u: url.value.trim() }); if (url.value.trim() && !gsUrlOk(url.value)) say('網址格式不太對：應該是 https://script.google.com/macros/s/…/exec', true); };
  const check = btn('檢查網址', async () => {
    cloudSet({ u: url.value.trim() });
    try { const r = await gmRequest({ method: 'GET', url: cloudCfg().u }); say(r && r.msg === 'hwh-relay' ? '網址正常（窗口有回應）。' : '有回應但不是查房卡窗口，請確認貼的是這份程式。', !(r && r.msg === 'hwh-relay')); } catch (e) { say(e.message, true); }
  });

  // 3. 手機設定 QR
  const qrWrap = mk('div', 'margin-top:6px;');
  qrWrap.hidden = true;
  const cv = mk('canvas'); cv.width = 520; cv.height = 520;
  qrWrap.append(cv, mk('div', 'font-size:12px;color:var(--tx2);', '這個 QR 只含網址與通關碼，不含密碼（密碼要在手機上自己輸入）。60 秒後自動隱藏。'));
  let qrTimer = null;
  const showCfg = btn('顯示手機設定 QR', () => {
    const c = cloudCfg();
    if (!cloudReady()) { say('請先完成步驟 1、3（密碼與網址）', true); return; }
    if (!gsUrlOk(c.u)) { say('網址格式不太對，請先確認', true); return; }
    drawQr(cv, cloudCfgEncode(c));
    qrWrap.hidden = false;
    clearTimeout(qrTimer); qrTimer = setTimeout(() => { qrWrap.hidden = true; }, 60000);
    say('手機：開查房卡 →「掃描」→ 對準這個 QR，然後在手機上輸入同一組密碼。成功後會出現「同步」鈕。');
  });

  // 4. 上傳
  const up = btn('上傳 ' + (alias || '目前病人'), async () => {
    if (!alias) { say('目前沒有病人', true); return; }
    try { say('加密並上傳中…'); const r = await cloudUpload(alias); say(`已上傳 ${alias}（${r.bytes} 字密文${r.lim === Infinity ? '，完整內容' : ''}）${cloudLimNote(r)}，不會自動刪除（要在手機按「刪除這位病人」）。手機按「同步」。`); } catch (e) { say(e.message, true); }
  });
  const clr = btn('清除雲端全部', async () => {
    if (!cloudReady() || !confirm('刪除雲端 Sheet 上所有卡片密文？')) return;
    try { await cloudClear(cloudCfg(), gmSend(cloudCfg())); say('雲端已清空。'); } catch (e) { say(e.message, true); }
  });

  // ---- 電話簿：新電腦只輸入密碼；設定完成後按「儲存」 ----
  const dirIn = mk('input', 'width:100%;', '');
  dirIn.placeholder = '電話簿網址（只需貼一次）https://script.google.com/macros/s/…/exec';
  dirIn.value = GM_getValue('hwh:dirurl', '');
  dirIn.onchange = () => GM_setValue('hwh:dirurl', dirIn.value.trim());
  const dirRow = mk('div'); dirRow.append(dirIn); dirRow.hidden = !!DIR_URL_DEFAULT;
  const pw0 = mk('input', '', '');
  pw0.type = 'password'; pw0.autocomplete = 'off'; pw0.placeholder = '輸入你的密碼';
  const fetchCfg = btn('用密碼帶入', async () => {
    try {
      if (!dirRow.hidden) GM_setValue('hwh:dirurl', dirIn.value.trim());
      say('查詢中…（約 1 秒的運算）');
      const r = await dirLookup(dirSend(), pw0.value);
      const k = await cloudKeys(pw0.value);
      cloudSet({ u: r.u, p: pw0.value, t: k.tok });
      pw.value = pw0.value; url.value = r.u; refreshKey(); refreshDir();
      say('已帶入！窗口網址與密碼都設好了，可以直接上傳（步驟 5）。');
    } catch (e) { say(e.message, true); }
  });
  const dirStat = mk('div', 'font-size:12px;margin-top:4px;');
  const refreshDir = () => { dirStat.textContent = dirUrl() ? '按「儲存」後，換新電腦／手機只要輸入密碼就能帶入。' : '還沒設定電話簿網址（見上方欄位）。'; };
  const reg = btn('儲存', async () => {
    const c = cloudCfg();
    if (!c.p || !gsUrlOk(c.u)) { say('請先完成密碼（步驟 1）與網址（步驟 3）', true); return; }
    try { if (!dirRow.hidden) GM_setValue('hwh:dirurl', dirIn.value.trim()); say('儲存中…'); await dirRegister(dirSend(), c.p, c.u.trim()); say('已儲存。之後在新電腦或手機，只要輸入這組密碼就會帶回網址。'); refreshDir(); } catch (e) { say(e.message, true); }
  });
  const unreg = btn('註銷帳號', async () => {
    const c = cloudCfg();
    if (!c.p) { say('這台電腦還沒設定密碼，沒有帳號可註銷', true); return; }
    if (!confirm('註銷帳號：從電話簿刪除這組密碼的紀錄。之後新電腦／手機就不能只靠密碼帶入。你的 Google Sheet 和已經設好的裝置不受影響。確定？')) return;
    try { await dirRemove(dirSend(), c.p); say('帳號已註銷（電話簿裡的紀錄已刪除）。'); } catch (e) { say(e.message, true); }
  });
  const row = (...k) => { const d = mk('div'); d.append(...k); return d; };
  ov.body.append(intro, sec('0　新電腦：已經有帳號了？只輸入密碼'), dirRow, pw0, row(fetchCfg), dirStat, sec('1　設定你的密碼'), pw, row(showPw, gen), keyLine,
    sec('2　複製 Apps Script 程式，貼到 Google Sheet 並部署'), row(copy), code,
    sec('3　貼上部署後的 /exec 網址'), url, row(check, reg, unreg),
    sec('4　手機掃一次設定 QR，再輸入同一組密碼'), row(showCfg), qrWrap,
    sec('5　上傳這位病人'), row(up, clr), stat);
  const prevClose = ov.onClose;
  ov.onClose = () => { clearTimeout(qrTimer); if (prevClose) prevClose(); };
  refreshKey(); refreshDir();
  return ov;
}


/* ---- draft-page ---- */
/* HIS 的「Progress Note 新增頁」與「Admission Note 編輯頁」：加一顆「帶入手機草稿」。
   這是腳本第一個會「寫進」HIS 頁面的功能，所以限制很死：
   - 只在上面兩種頁面出現（notePageKind 用網址路徑＋action 判斷）
   - 只對文字框／文字區／勾選框設值並送出 input/change 事件；絕不點 HIS 的任何按鈕（暫時存檔、送出、重新填寫、帶入、清除內容…）
   - 床號必須和草稿一致（progress：ward＋bedno；admission：adiward＋adibed），不一致就擋下，沒有「強制帶入」
   - 預設不蓋掉頁面上已經有字的欄位（要勾「覆蓋」才會蓋）
   - 帶入後使用者自己檢查、自己按 HIS 的送出 */
function draftPageInit(env) {
  const doc = env.doc;
  const kind = notePageKind(env.loc);
  if (!kind) return null;
  if (doc.getElementById('hwh-draft')) return null;
  const form = NOTE_FORMS[kind];
  const labelOf = new Map(noteFieldList(kind).map((f) => [f.k, f.l]));
  const mk = (tag, css, text) => { const e = doc.createElement(tag); if (css) e.style.cssText = css; if (text != null) e.textContent = text; return e; };
  let loaded = null; let busy = false;

  const host = mk('div', 'position:fixed;right:14px;bottom:14px;z-index:2147483000;font:13px/1.5 "Microsoft JhengHei",sans-serif;color:#222;');
  host.id = 'hwh-draft';
  const toggle = mk('button', 'background:#2a6df4;color:#fff;border:0;border-radius:20px;padding:9px 16px;font-size:14px;box-shadow:0 2px 10px rgba(0,0,0,.35);cursor:pointer;', '帶入手機草稿');
  toggle.type = 'button';
  const panel = mk('div', 'display:none;width:300px;margin-bottom:8px;background:#fff;border:1px solid #888;border-radius:10px;padding:10px 12px;box-shadow:0 4px 18px rgba(0,0,0,.35);');
  const title = mk('div', 'font-weight:700;margin-bottom:4px;', form.name + ' 草稿');
  const msg = mk('div', 'min-height:1.5em;white-space:pre-wrap;word-break:break-word;margin:4px 0 8px;');
  const owLab = mk('label', 'display:flex;gap:6px;align-items:center;margin:4px 0;font-size:12px;');
  const ow = mk('input'); ow.type = 'checkbox';
  owLab.append(ow, doc.createTextNode('頁面已有內容的欄位也覆蓋'));
  const row = mk('div', 'display:flex;gap:8px;');
  const bRead = mk('button', 'flex:1;padding:6px;cursor:pointer;', '1. 讀取手機草稿'); bRead.type = 'button';
  const bFill = mk('button', 'flex:1;padding:6px;cursor:pointer;', '2. 帶入'); bFill.type = 'button'; bFill.disabled = true;
  row.append(bRead, bFill);
  const foot = mk('div', 'margin-top:8px;font-size:11px;color:#666;', '只會填欄位，不會按「暫時存檔」或「送出」；填完請自己檢查再送。');
  panel.append(title, msg, owLab, row, foot);
  host.append(panel, toggle);
  doc.body.appendChild(host);

  const say = (t, bad) => { msg.textContent = t; msg.style.color = bad ? '#c0392b' : '#222'; };
  const pageBed = () => notePageBed(doc, kind);
  toggle.onclick = () => { panel.style.display = panel.style.display === 'none' ? 'block' : 'none'; if (panel.style.display === 'block' && !msg.textContent) say('頁面床號：' + (pageBed() || '（還沒選病人）') + '\n按「讀取」把手機上這床的草稿抓下來。'); };

  async function read() {
    if (busy) return; busy = true; loaded = null; bFill.disabled = true;
    try {
      const bed = pageBed();
      if (!bed) { say('讀不到頁面的床號（請先在 HIS 選好病人，讓床號欄有資料）', true); return; }
      if (!env.ready()) { say('還沒設定雲端同步（Tampermonkey 選單 → 傳到手機（Google Sheet）設定）', true); return; }
      say('讀取中…');
      const r = await env.pull();
      let hit = null; const others = [];
      for (const [alias, m] of Object.entries(r.memos || {})) {
        const d = m && m.dr ? noteDraftClean(kind, m.dr[kind]) : null;
        if (!d || noteDraftEmpty(d)) continue;
        if (noteBedOfAlias(alias) === bed) hit = { alias, m, d }; else others.push(alias);
      }
      if (!hit) { say('手機上沒有 ' + bed + ' 的 ' + form.short + ' 草稿' + (others.length ? '\n（有草稿的床：' + others.join('、') + '）' : '') + '\n床號以手機卡片為準；手機要先按同步。', true); return; }
      loaded = { bed, alias: hit.alias, memo: hit.m, draft: hit.d };
      const n = Object.keys(hit.d.f).length;
      say('找到 ' + hit.alias + ' 的草稿：' + n + ' 個欄位，手機更新於 ' + new Date(hit.d.ts).toLocaleString('zh-TW', { hour12: false }) + (hit.d.filled ? '\n（之前已帶入過一次）' : '') + '\n確認頁面床號是 ' + bed + ' 後按「帶入」。');
      bFill.disabled = false;
    } catch (e) { say('讀取失敗：' + ((e && e.message) || e), true); } finally { busy = false; }
  }

  async function fill() {
    if (busy || !loaded) return; busy = true;
    try {
      const bed = pageBed();
      if (!bed || bed !== loaded.bed) { // 床號一定要一致；沒有強制選項
        const want = loaded.bed; loaded = null; bFill.disabled = true;
        say('床號不符，已擋下：頁面是 ' + (bed || '（空）') + '，草稿是 ' + want + '。請重新讀取。', true); return;
      }
      const res = noteFill(doc, kind, loaded.draft, { overwrite: ow.checked });
      const nm = (arr) => arr.map((k) => labelOf.get(k) || k).join('、');
      let t = '已帶入 ' + res.filled.length + ' 個欄位。請逐欄檢查後自己送出。';
      if (res.kept.length) t += '\n頁面已有內容、沒覆蓋：' + nm(res.kept) + '（要蓋掉請勾「覆蓋」再按一次）';
      if (res.missing.length) t += '\n頁面上找不到：' + nm(res.missing);
      if (res.skipped.length) t += '\n唯讀／不支援、略過：' + nm(res.skipped);
      say(t, !!(res.missing.length || res.skipped.length));
      try { // 回寫「已帶入」時間，手機上會顯示
        const dr = Object.assign({}, loaded.memo.dr || {}); const cur = Object.assign({}, loaded.draft, { filled: env.now() });
        dr[kind] = cur;
        await env.push({ a: loaded.alias, note: loaded.memo.note || null, ink: loaded.memo.ink || null, dr }, loaded.memo.n || 0);
        loaded.draft = cur; loaded.memo = Object.assign({}, loaded.memo, { dr });
      } catch (e) { msg.textContent += '\n（欄位已填好，但「已帶入」標記沒傳回手機：' + ((e && e.message) || e) + '）'; }
    } finally { busy = false; }
  }
  bRead.onclick = read; bFill.onclick = fill;
  return { host, read, fill, say, panel, toggle, ow };
}


/* ---- app ---- */
/* ===== 腳本主體：儲存、面板、各頁面流程（需要 Tampermonkey 的 GM_* API） ===== */
'use strict';

const CFG_DEFAULT = {
  hours: 24, // 護理紀錄回溯小時數
  bloodMode: 'before', // 血品規則：before | through | after | drop | off
  autoClose: true, // 子系統分頁擷取完自動關閉
  autoRun: false, // 進護理紀錄頁自動收集（需要先在 Chrome 允許此網站的彈出視窗）
  ttlHours: 12, // 暫存資料保存時間
  labsRows: 10, // 累積檢驗每種表保留幾筆
  tprHours: 96, // TPR 保留多久（0＝整個住院）
  labsHours: 0, // 累積檢驗只留幾小時內的（0＝不限，只受筆數上限）
  reportDays: 14, // 一般報告回溯天數（日曆日：1＝今天＋昨天；0＝從入院那天算起），清單、內文、資料包共用
  detailMax: 8, // 最多抓幾份報告內文
  cumulative: ['(累積)CBC', '(累積)SMAC'],
  nisBackPages: 1, // 紀錄整合自動往前翻幾頁（每頁一週）
  detailRe: '.', surgMax: 12, surgHours: 0,
  detailSkipSpec: 'blood|serum|plasma|urine|bld|stool', // 檢驗類檢體：已有累積報告，不抓內文
  detailKeepRe: 'cultur|gram|smear|path|pcr|cytolog',
};
const cfg = () => Object.assign({}, CFG_DEFAULT, GM_getValue('hwh:cfg', {}) || {}, GM_getValue('hwh:runcfg', {}) || {}); // 最後一層＝本次收集套餐的時間窗（各視窗共用）

/* ===== 收集套餐（查房完整／查房精簡／接新病人／報新病人）：每個項目「抓不抓」與「抓多久」都有預設，可在面板的「收集項目」自訂（各套餐各自記住） ===== */
const ITEMS = [ // [id, 名稱, 時間窗欄位, 單位]
  ['hint', '住院註記提示'],
  ['tpr', '生命徵象 TPR＋血氧', 'tprHours', 'hr'],
  ['hw', '身高體重'],
  ['labs', '檢驗（CBC／SMAC 累積）', 'labsHours', 'hr'],
  ['reports', '一般報告（清單與內文）', 'reportDays', '天'],
  ['surgery', '手術紀錄', 'surgHours', 'hr'],
  ['admission', '住院病摘（入院紀錄：主訴／現在疾病／過去病史／臆斷）'],
  ['discharge', '出院病摘（最近幾篇）', 'dischargeN', '篇'],
  ['opd', '門診紀錄', null, null, ['opdAll', '每科最新一筆內文']],
  ['er', '急診紀錄（最近一篇）'],
  ['orders', '檢查／檢驗醫囑'],
  ['treat', '治療處置'],
  ['meds', '住院處方（使用中藥品）'],
  ['notes', '病程紀錄內文', 'notesHours', 'hr'],
  ['nursing', '護理紀錄（NIS）', 'hours', 'hr'],
  ['nurseAdm', '護理入院評估（NIS，入院評估PDF）'],
  ['nis', 'I/O 紀錄整合（NIS，含前一週）'],
];
const ALL_ON = Object.fromEntries(ITEMS.flatMap((x) => [[x[0], true]].concat(x[4] ? [[x[4][0], true]] : [])));
const PRESET_DEF = {
  // 查房（完整）：同上，加讀最新一篇住院病摘（主訴／現在疾病／過去病史／臆斷）
  AF: { label: '查房（完整）', on: Object.assign({}, ALL_ON, { discharge: false, opd: false, opdAll: false, er: false, nurseAdm: false }), win: { tprHours: 24, labsHours: 120, labsRows: 40, reportDays: 1, detailMax: 5, surgMax: 3, surgHours: 24, hours: 24, nisBackPages: 1, dischargeN: 1, notesHours: 24 } },
  // 查房（精簡）：每天查房用，不讀住院病摘（原本的「A 查房」，各人自訂的項目設定沿用）
  A: { label: '查房（精簡）', on: Object.assign({}, ALL_ON, { admission: false, discharge: false, opd: false, opdAll: false, er: false, nurseAdm: false }), win: { tprHours: 24, labsHours: 120, labsRows: 40, reportDays: 1, detailMax: 5, surgMax: 3, surgHours: 24, hours: 24, nisBackPages: 1, dischargeN: 1, notesHours: 24 } },
  // 接新病人：剛入院，住院中的生命徵象／醫囑／處置／處方／病程／護理／I/O 都還沒有，不抓；住院病摘也還沒寫，不抓；抓的是過去的紀錄
  B: { label: '接新病人', on: Object.assign({}, ALL_ON, { admission: false, tpr: false, orders: false, treat: false, meds: false, notes: false, nursing: false, nis: false }), win: { tprHours: 72, labsHours: 120, labsRows: 10, reportDays: 3, detailMax: 8, surgMax: 20, surgHours: 0, hours: 24, nisBackPages: 1, dischargeN: 1, notesHours: 0 } },
  // 報新病人：整個住院的資料（0＝不設時間限制，HIS 頁面給多少抓多少）；住院病摘與最新出院病摘若是同一次入院，只讀出院病摘
  C: { label: '報新病人', on: Object.assign({}, ALL_ON, { nurseAdm: false }), win: { tprHours: 0, labsHours: 120, labsRows: 40, reportDays: 5, detailMax: 40, surgMax: 20, surgHours: 0, hours: 0, nisBackPages: 2, dischargeN: 3, notesHours: 0 } },
};
/* 「整個住院」的時間下限：生命徵象、一般報告等清單會跨好幾次住院串在一起，窗口填 0 時就從本次入院時間算起 */
const admitDate = (alias) => { const a = getData(alias).modules.admit; return a && a.start ? new Date(a.start.replace(/\//g, '-').replace(' ', 'T') + ':00') : null; };
const winSince = (alias, amount, unitMs) => (amount > 0 ? new Date(Date.now() - amount * unitMs) : (admitDate(alias) || new Date(0)));
const surgInWin = (dateTxt, hours) => { const d = dateIn(dateTxt); if (!d) return true; const cut = new Date(Date.now() - hours * 3600000); return d >= `${cut.getFullYear()}/${String(cut.getMonth() + 1).padStart(2, '0')}/${String(cut.getDate()).padStart(2, '0')}`; };
/* 依套餐產生某位病人的資料包 */
function packFor(alias, mode) {
  const p = presetFor(mode);
  return buildPack(alias, getData(alias).modules, { mode, days: p.win.tprHours > 0 ? Math.max(1, Math.ceil(p.win.tprHours / 24)) : 400, reportDays: p.win.reportDays, labRows: p.win.labsRows, off: Object.entries(p.on).filter(([, v]) => !v).map(([k]) => k) });
}
const curMode = () => { const m = GM_getValue('hwh:mode', 'A'); return PRESET_DEF[m] ? m : 'A'; };
function presetFor(mode) {
  const d = PRESET_DEF[mode] || PRESET_DEF.A;
  const u = GM_getValue('hwh:preset:' + mode, null) || {};
  const win = Object.assign({}, d.win, u.win || {});
  if (u.win && u.win.reportDays == null && u.win.reportHours != null) win.reportDays = u.win.reportHours > 0 ? Math.ceil(u.win.reportHours / 24) : 0; // 舊版存的是小時
  delete win.reportHours; delete win.detailHours;
  return { on: Object.assign({}, d.on, u.on || {}), win };
}
/* 開始收集：把套餐展開成「本次要抓哪些、時間窗多長」，存起來讓所有視窗（病人頁、NIS、子分頁）共用 */
function applyRun(mode) {
  const p = presetFor(mode);
  const w = p.win;
  GM_setValue('hwh:run', { mode, on: p.on, ts: Date.now() });
  GM_setValue('hwh:runcfg', { tprHours: w.tprHours, reportDays: w.reportDays, labsHours: w.labsHours, detailMax: w.detailMax, surgMax: w.surgMax, surgHours: w.surgHours, labsRows: w.labsRows, hours: w.hours, nisBackPages: w.nisBackPages, dischargeN: w.dischargeN, notesHours: w.notesHours });
  return p;
}
const runOn = (id) => { const r = GM_getValue('hwh:run', null); return !r || !r.on || r.on[id] !== false; };
const stepItem = (sid) => (sid.startsWith('cum:') ? 'labs' : sid === 'spo2' ? 'tpr' : sid);

/* ---------- 安全：只讀防護 ----------
 * 腳本只允許點「查詢類」按鈕（選單、查詢、翻頁、開子系統的入口），
 * 任何標籤含編輯／刪除／DC／送出／開立／簽／帶入／清除…的元素一律拒絕。 */
const DENY_RE = /編輯|Ditto|刪除|DC|停藥|送出|確定|儲存|開立|簽|帶入|清除|新增|組套|移除|列印|登出|離開|取消/;
const ALLOW_LABELS = new Set(['TPR', '生命徵象', '一般報告', '查詢', '住院處方', '檢查驗醫囑', '治療處置', '病程紀錄', '護理紀錄PDF', '入院評估PDF', '紀錄整合查詢', '第一頁', '前一頁', '下一頁', '最後頁', '顯示一天', '顯示三天', '顯示七天', '重新整理', '連結NIS', '護理紀錄', '手術紀錄', '手術紀錄明細', '住院病摘', '住院病摘明細','住院病歷', '出院病摘', '出院病摘明細', '門診紀錄', '門診明細', '急診紀錄', '急診明細']);
function safeClick(el, label) {
  const txt = norm(el.value || el.textContent || el.title || '');
  if (DENY_RE.test(txt) || DENY_RE.test(label)) throw new Error('已阻擋：' + (txt || label));
  if (!(ALLOW_LABELS.has(label) || /^\(累積\)/.test(label) || label === '報告連結')) throw new Error('不在允許清單：' + label);
  el.click();
}

/* ---------- 儲存（跨網域，用 GM 儲存；資料只放在這台電腦的 Tampermonkey） ---------- */
const K_CUR = 'hwh:current';
const K_DATA = 'hwh:data:';
function getCurrent() {
  const c = GM_getValue(K_CUR, null);
  return c && Date.now() - c.ts < 6 * 3600 * 1000 ? c : null;
}
const setCurrent = (c) => GM_setValue(K_CUR, c);
/* 多個分頁（主頁＋醫囑／處置／處方／病程子頁）各自「讀整份→改一個模組→整份寫回」，兩邊幾乎同時寫會互相蓋掉（某個模組存了又不見，也沒有錯誤訊息）。
 * 所以每個模組另外存一份備份（hwh:bak:病人:模組），讀取時把「比主資料新、或主資料裡不見了」的備份補回去。 */
const K_BAK = 'hwh:bak:';
const getData = (alias) => {
  const d = GM_getValue(K_DATA + alias, { modules: {}, updated: 0 });
  try {
    for (const k of GM_listValues()) {
      if (!k.startsWith(K_BAK + alias + '|')) continue;
      const m = GM_getValue(k, null); const key = k.slice((K_BAK + alias + '|').length);
      if (m && m.ts && (!d.modules[key] || d.modules[key].ts < m.ts)) { d.modules[key] = m; d.updated = Math.max(d.updated || 0, m.ts); }
    }
  } catch (e) { /* 沒有 GM_listValues 的環境就只用主資料 */ }
  return d;
};
/* 存進模組前，所有文字再過一次「醫療人員姓名」遮蔽（報告醫師、Reported By、治療處置註記的醫師姓名／燈號、DOC 代碼…）；主刀欄（surgeon）原樣保留 */
function staffDeep(o, key) {
  if (typeof o === 'string') return key === 'surgeon' ? o : scrubStaff(o).replace(/\s*\b[A-Z]{1,3}\d{16,}\b/g, ''); // 後面這段：HIS 內部流水號（如飲食醫囑名稱後的 GL0000…）
  if (Array.isArray(o)) return o.map((x) => staffDeep(x, key));
  if (o && typeof o === 'object') { const r = {}; for (const k of Object.keys(o)) r[k] = staffDeep(o[k], k); return r; }
  return o;
}
function saveModule(alias, key, payload) {
  const d = getData(alias);
  d.modules[key] = Object.assign({ ts: Date.now() }, staffDeep(payload, ''));
  d.updated = Date.now();
  GM_setValue(K_DATA + alias, d);
  GM_setValue(K_BAK + alias + '|' + key, d.modules[key]);
}
function purgeStale() {
  const ttl = cfg().ttlHours * 3600 * 1000;
  for (const k of GM_listValues()) {
    if (k.startsWith(K_BAK)) { const m = GM_getValue(k, null); if (!m || Date.now() - (m.ts || 0) > ttl) GM_deleteValue(k); continue; }
    if (k.startsWith(K_DATA)) {
      const d = GM_getValue(k, null);
      if (!d || Date.now() - (d.updated || 0) > ttl) GM_deleteValue(k);
    }
  }
}
function clearAll() {
  for (const k of GM_listValues()) if (k.startsWith('hwh:data:') || k.startsWith(K_BAK) || k.startsWith('hwh:autoDone:') || k === K_CUR) GM_deleteValue(k);
  try { sessionStorage.removeItem('hwh:q'); } catch (e) { /* ignore */ }
}

async function sha(s) {
  let salt = GM_getValue('hwh:salt', '');
  if (!salt) { salt = String(Math.random()).slice(2) + Date.now(); GM_setValue('hwh:salt', salt); }
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + s));
  return [...new Uint8Array(buf)].slice(0, 6).map((b) => b.toString(16).padStart(2, '0')).join('');
}

/* ---------- 病人識別：只用「床號代稱」，病歷號只存雜湊用來比對 ---------- */
function getParam(name) {
  const p = new URLSearchParams(location.search);
  for (const [k, v] of p) if (k.toLowerCase() === name.toLowerCase()) return v;
  return null;
}
function aliasFromTitle(t) {
  const m = /([A-Z]\d{3}|[A-Z]{1,4}\d{0,3})\s*-\s*(\d{1,3})\s*\(/.exec(t || '');
  return m ? `${m[1]}-${m[2]}` : null;
}
function phiFromTitle() {
  const m = /^(\S{2,5})\s+(\d{6,9})\s/.exec(document.title || '');
  return m ? { name: m[1], mrn: m[2], birth: '' } : null;
}
function mrnFromTitleDigits() {
  const m = /(?:^|\s)(\d{7,8})(?:\s|$)/.exec(document.title || '');
  return m ? m[1] : null;
}
async function resolveTarget(candidateMrn) {
  const cur = getCurrent();
  if (!cur) return { ok: false, reason: '尚無目前病人：請回到電子病歷病人頁按 F5 重新整理一次（剛換過腳本版本時需要）' };
  if (candidateMrn) {
    const h = await sha(candidateMrn);
    if (cur.mrnHash && h !== cur.mrnHash) return { ok: false, reason: '此頁病人與目前選取的病人不同，已略過' };
    return { ok: true, alias: cur.alias, verified: true };
  }
  return { ok: true, alias: cur.alias, verified: false };
}

/* ---------- 面板 ---------- */
const CLOUD_SVG = '<svg viewBox="0 0 48 32" width="30" height="20" aria-hidden="true"><path d="M13 29a9.5 9.5 0 0 1-1.5-18.9A12 12 0 0 1 34 8.5 9 9 0 0 1 38 9.2a9.4 9.4 0 0 1-1 19.8z" fill="#eaf4ff" stroke="#fff" stroke-width="1"/><circle cx="19" cy="19" r="1.7" fill="#2b6cb0"/><circle cx="29" cy="19" r="1.7" fill="#2b6cb0"/><circle cx="15.5" cy="22" r="2.2" fill="#ffb3c1" opacity=".8"/><circle cx="32.5" cy="22" r="2.2" fill="#ffb3c1" opacity=".8"/><path d="M21.5 22.2q2.5 2.6 5 0" fill="none" stroke="#2b6cb0" stroke-width="1.5" stroke-linecap="round"/></svg>';
function makePanel(title) {
  const old = document.getElementById('hwh-panel');
  if (old) old.remove();
  const root = document.createElement('div');
  root.id = 'hwh-panel';
  root.style.cssText = 'position:fixed;top:60px;right:8px;z-index:2147483000;width:260px;background:#fff;border:1px solid #888;border-radius:6px;box-shadow:0 2px 8px rgba(0,0,0,.3);font:12px/1.45 sans-serif;color:#222;';
  const head = document.createElement('div');
  const ttl = document.createElement('span');
  ttl.textContent = title + '（唯讀）';
  ttl.style.cssText = 'flex:1;';
  head.appendChild(ttl);
  head.style.cssText = 'padding:4px 8px;background:#2b6cb0;color:#fff;cursor:pointer;border-radius:5px 5px 0 0;font-weight:bold;display:flex;align-items:center;gap:6px;';
  if (window.top === window) { // 右上角的小雲朵：點開＝雲端傳送設定
    const cb = document.createElement('span');
    cb.title = '雲端傳送設定';
    cb.style.cssText = 'cursor:pointer;display:inline-flex;';
    cb.innerHTML = CLOUD_SVG;
    cb.onclick = (e) => { e.stopPropagation(); const cur = getCurrent(); showCloudOverlay(cur ? cur.alias : ''); };
    head.appendChild(cb);
  }
  const body = document.createElement('div');
  body.style.cssText = 'padding:6px 8px;';
  head.onclick = () => { body.style.display = body.style.display === 'none' ? '' : 'none'; };
  root.append(head, body);
  document.body.appendChild(root);
  const statusEl = document.createElement('div');
  statusEl.style.cssText = 'margin-bottom:4px;white-space:pre-wrap;';
  const listEl = document.createElement('div');
  listEl.style.cssText = 'margin-bottom:4px;color:#444;white-space:pre-wrap;';
  const btnBox = document.createElement('div');
  body.append(statusEl, listEl, btnBox);
  return {
    root,
    status: (t) => { statusEl.textContent = t; },
    statusText: () => statusEl.textContent,
    list: (t) => { listEl.textContent = t; },
    button(label, fn) {
      const b = document.createElement('button');
      b.textContent = label;
      b.style.cssText = 'margin:2px 4px 2px 0;padding:2px 6px;font-size:12px;cursor:pointer;';
      b.onclick = async () => { try { await fn(); } catch (e) { statusEl.textContent = '錯誤：' + (e && e.message ? e.message : e); } };
      btnBox.appendChild(b);
      return b;
    },
    el: (node) => { btnBox.appendChild(node); return node; },
  };
}

const MOD_LABEL = { tpr: '生命徵象TPR', spo2: '血氧', hw: '身高體重', labs: '檢驗', reports: '一般報告', nis: 'I/O(NIS)', meds: '處方', orders: '醫囑', treat: '治療處置', notes: '病程清單', nursing: '護理紀錄', nurseAdm: '護理入院評估', surgery: '手術紀錄', hint: '住院註記提示', admission: '住院病摘', discharge: '出院病摘', opd: '門診紀錄', er: '急診紀錄', extra: '補充頁' };
const ERR_ROUTE = { orders: 'orders', treat: 'treat', meds: 'meds', notes: 'notes', nis: 'nis' };
function checklist(alias) {
  const d = getData(alias);
  const on = presetFor(curMode()).on;
  const itemOf = (k) => (k === 'spo2' ? 'tpr' : k);
  return Object.keys(MOD_LABEL).filter((k) => (k !== 'extra' || d.modules.extra) && (d.modules[k] || on[itemOf(k)] !== false))
    .map((k) => {
      const e = ERR_ROUTE[k] ? GM_getValue('hwh:err:' + ERR_ROUTE[k], null) : null;
      if (d.modules[k] && e && e.t > d.modules[k].ts && Date.now() - e.t < 15 * 60 * 1000) return `✘ ${MOD_LABEL[k]}：${e.msg}（目前是 ${stamp(d.modules[k].ts).slice(11)} 的舊資料）`;
      if (d.modules[k]) return `✔ ${MOD_LABEL[k]} ${stamp(d.modules[k].ts).slice(11)}`;
      return e && Date.now() - e.t < 15 * 60 * 1000 ? `✘ ${MOD_LABEL[k]}：${e.msg}` : `· ${MOD_LABEL[k]}`;
    }).join('\n');
}

async function copyText(text) {
  try { GM_setClipboard(text); return true; } catch (e) { /* 改用瀏覽器 API */ }
  try { await navigator.clipboard.writeText(text); return true; } catch (e) { return false; }
}

/* ===================== EMR 病人頁（web9） ===================== */
/* 腳本自己點開的子分頁（醫囑／處置／處方／病程）才讀、讀完才關：點之前先留下記號，新分頁載入時比對。使用者自己開的分頁不讀也不關。 */
const SUB_ROUTE = { 檢查驗醫囑: 'orders', 治療處置: 'treat', 住院處方: 'meds', 病程紀錄: 'notes' };
const finMark = (k) => GM_setValue('hwh:fin:' + k, Date.now()); // 這一項「處理完了」的記號（成功、失敗、沒資料都寫）：主頁看到記號就不必再空等
/* 計時：從按「收集」起算各段完成的秒數，收集完顯示在狀態列，方便找出哪一段慢 */
function timingLine() {
  const run = GM_getValue('hwh:run', null);
  if (!run) return '';
  const s = (v) => (v && v >= run.ts ? ((v - run.ts) / 1000).toFixed(1) : '–');
  const f = (k) => s(GM_getValue('hwh:fin:' + k, 0));
  return `計時（秒，從按收集起算）：主頁 ${s(GM_getValue('hwh:t:main', 0))}｜子頁 醫囑 ${f('orders')}／處置 ${f('treat')}／處方 ${f('meds')}／病程 ${f('notes')}（全部 ${s(GM_getValue('hwh:t:subs', 0))}）｜NIS 護理 ${f('nursing')}／紀錄整合 ${f('nis')}`;
}
const markSub = (label) => { const r = SUB_ROUTE[label]; if (r) GM_setValue('hwh:sub:' + r, Date.now()); };
const menuLink = (text) => [...document.querySelectorAll('#menu a')].find((a) => norm(a.textContent).replace(/»$/, '').trim() === text);

function emrSteps(c) {
  const homeBtn = (label) => [...document.querySelectorAll('input[type=button],input[type=submit]')].find((b) => norm(b.value) === label && b.closest('form'));
  const steps = [];
  steps.push({
    id: 'hint', label: '首頁「住院註記提示」',
    ready: () => true, // 首頁方框本來就在頁面上（切到別的分頁也還在 DOM），不用點任何東西
    capture(alias) {
      const t = parseAdmitHint(document);
      if (t === null) { const d = getData(alias); if (d.modules.hint) { delete d.modules.hint; GM_setValue(K_DATA + alias, d); GM_deleteValue(K_BAK + alias + '|hint'); } return; } // 這位病人首頁沒有這個方框
      saveModule(alias, 'hint', { text: scrubText(t, phiFromTitle()).slice(0, 4000) });
    },
  });
  steps.push({
    id: 'subs', label: '開啟醫囑／處置／處方／病程（新分頁自動擷取）',
    async exec() {
      for (const lb of ['檢查驗醫囑', '治療處置', '住院處方', '病程紀錄']) {
        if (!runOn(SUB_ROUTE[lb])) continue; // 這個套餐沒勾的子頁不開
        const b = homeBtn(lb);
        if (b) { markSub(lb); safeClick(b, lb); await sleep(600); } // 先用短間隔；收集結束時缺的子頁會再用較長間隔補抓
      }
    },
  });
  steps.push({
    id: 'tpr', label: 'TPR',
    ready: () => !!activeRoot(document).querySelector('#tprlist'),
    capture(alias) {
      const rows = parseTPR(document) || [];
      const since = winSince(alias, c.tprHours, 3600000);
      saveModule(alias, 'tpr', { rows: rows.filter((r) => { const d = parseDT(r.t, ''); return d && d >= since; }) });
    },
    trigger() { const a = menuLink('TPR'); if (!a) throw new Error('找不到 TPR 選單'); safeClick(a, 'TPR'); },
  });
  steps.push({
    id: 'spo2', label: '血氧',
    ready: () => selectedText(activeRoot(document).querySelector('select[name=pbvtype]')) === '血氧濃度' && !!parseSpo2(document),
    capture(alias) {
      const rows = parseSpo2(document) || [];
      const since = winSince(alias, c.tprHours, 3600000);
      saveModule(alias, 'spo2', { rows: rows.filter((r) => { const d = parseDT(r.t, ''); return d && d >= since; }) });
    },
    async trigger() {
      let sel = activeRoot(document).querySelector('select[name=pbvtype]');
      if (!sel) {
        const a = menuLink('生命徵象');
        if (!a) throw new Error('找不到生命徵象選單');
        safeClick(a, '生命徵象');
        sel = await waitFor(() => activeRoot(document).querySelector('select[name=pbvtype]'), 8000, 300);
        if (!sel) return; // 整頁重新載入的環境：新頁面會接續
      }
      const i = [...sel.options].findIndex((o) => norm(o.text) === '血氧濃度');
      if (i < 0) throw new Error('找不到血氧選項');
      sel.selectedIndex = i;
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      const b = activeRoot(document).querySelector('input[name=b1]');
      if (!b) throw new Error('找不到查詢鈕');
      safeClick(b, '查詢');
    },
  });
  steps.push({
    id: 'hw', label: '身高體重',
    ready: () => selectedText(activeRoot(document).querySelector('select[name=pbvtype]')) === '身高體重' && !!parseHeightWeight(document),
    capture(alias) {
      const rows = parseHeightWeight(document) || [];
      saveModule(alias, 'hw', { rows: rows.slice(-5) });
    },
    async trigger() {
      let sel = activeRoot(document).querySelector('select[name=pbvtype]');
      if (!sel) {
        const a = menuLink('生命徵象');
        if (!a) throw new Error('找不到生命徵象選單');
        safeClick(a, '生命徵象');
        sel = await waitFor(() => activeRoot(document).querySelector('select[name=pbvtype]'), 8000, 300);
        if (!sel) return;
      }
      const i = [...sel.options].findIndex((o) => norm(o.text) === '身高體重');
      if (i < 0) throw new Error('找不到身高體重選項');
      sel.selectedIndex = i;
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      const b = activeRoot(document).querySelector('input[name=b1]');
      if (!b) throw new Error('找不到查詢鈕');
      safeClick(b, '查詢');
    },
  });
  const sigOf = () => { const t = activeRoot(document).querySelector('#resdtable'); return t && t.rows[0] ? [...t.rows[0].cells].map((x) => norm(x.textContent)).join(',') : ''; };
  for (const label of c.cumulative) {
    steps.push({
      id: 'cum:' + label, label,
      // 選單文字會先換、表格內容晚一點才換：要確認欄位組合和上一個項目不同
      ready: () => { const r = activeRoot(document); if (!r.querySelector('#resdtable') || sigOf() === sessionStorage.getItem('hwh:lastSig')) return false; if (selectedText(r.querySelector('#resdtype')) === label) return true; return label === '(累積)CBC' && /WBC/.test(sigOf()) && /HGB/.test(sigOf()); }, // 實測：點選單後表格換成 CBC 欄位，下拉選單仍停在 SMAC，只看選單文字會一直等不到 → CBC 改看欄位（WBC／HGB）
      capture(alias) {
        const t = parseCumulative(document);
        if (!t) throw new Error('解析失敗：' + label);
        const labs = getData(alias).modules.labs || { tables: {} };
        let rows = t.rows;
        if (c.labsHours > 0) { const cut = Date.now() - c.labsHours * 3600000; rows = rows.filter((r) => { const d = parseDT(r.t, ''); return d && d.getTime() >= cut; }); }
        labs.tables[label] = { type: label, cols: t.cols, rows: rows.slice(-(c.labsRows || 10)) };
        saveModule(alias, 'labs', { tables: labs.tables, hours: c.labsHours || 0 });
        sessionStorage.setItem('hwh:lastSig', sigOf());
      },
      trigger() { const a = menuLink(label); if (!a) throw new Error('找不到選單：' + label); safeClick(a, label); },
    });
  }
  steps.push({
    id: 'surgery', label: '手術紀錄',
    ready: () => !!activeRoot(document).querySelector('#opnlist'),
    capture(alias) {
      const t = activeRoot(document).querySelector('#opnlist');
      const { headers, rows } = readTable(t);
      const iD = colIndex(headers, '手術日期');
      const iN = colIndex(headers, '手術名稱');
      const iS = colIndex(headers, '主刀');
      let list = rows.map((r) => ({ date: norm(r[iD] || ''), name: cleanOpName(norm(r[iN] || '')), surgeon: norm(r[iS] || '') })).filter((r) => r.date || r.name);
      if (c.surgHours > 0) list = list.filter((r) => surgInWin(r.date, c.surgHours)); // 手術日期只有日，用「日」比較：窗口涵蓋到的日子都算
      saveModule(alias, 'surgery', { list, hours: c.surgHours });
    },
    // 手術紀錄內文：逐筆點開日期連結（內容出現在 #opn），只留需要的欄位；最近 surgMax 筆
    async after(alias) {
      const root = activeRoot(document);
      const rowsA = [...root.querySelector('#opnlist').rows].filter((tr) => tr.querySelector('a') && (!(c.surgHours > 0) || surgInWin(norm(tr.querySelector('a').textContent), c.surgHours))).slice(0, c.surgMax);
      const box = () => activeRoot(document).querySelector('#opn');
      const m = getData(alias).modules.surgery || { list: [] };
      const phi = phiFromTitle();
      let fail = 0;
      for (const tr of rowsA) {
        const dateTxt = norm(tr.querySelector('a').textContent);
        const rec = m.list.find((r) => r.date === dateTxt && !r.parsed) || m.list.find((r) => !r.parsed);
        const before = norm(box() ? box().textContent : '');
        try { safeClick(tr.querySelector('a'), '手術紀錄明細'); } catch (e) { fail++; if (rec) rec.nb = 'f'; continue; }
        const got = await waitFor(() => { const t = norm(box() ? box().textContent : ''); return t && t !== before ? t : null; }, 8000, 300);
        if (!got || !rec) { fail++; if (rec) rec.nb = norm(box() ? box().textContent : '') ? 'f' : 'e'; continue; } // e＝HIS 那筆是空的；f＝點了但內容沒有更新（可能沒讀到）
        await waitStable(() => norm(box() ? box().textContent : ''), 500, 3000, 150);
        const text = (box().innerText || box().textContent || '').split('\n').map((l) => l.trim()).filter(Boolean).join('\n');
        Object.assign(rec, parseSurgeryDetail(scrubText(text, phi)));
        const pre = box().querySelector('pre');
        // 手術發現暨程序：HIS 在第 80 欄硬換行，改回依視窗寬度自然換行
        // <pre> 裡面通常只有發現與程序本文（標題「手術發現暨程序」在外面）；有標題就從標題之後開始
        if (pre && pre.textContent.trim()) rec.findings = scrubText(reflowPre(pre.textContent, /^手術發現暨程序/), phi);
        rec.findings = (rec.findings || '').slice(0, 6000);
        rec.parsed = 1; delete rec.nb;
      }
      saveModule(alias, 'surgery', { list: m.list, hours: c.surgHours, max: c.surgMax });
      if (fail && fail === rowsA.length) throw new Error('手術紀錄內文沒有出現');
    },
    trigger() { const a = menuLink('手術紀錄'); if (!a) throw new Error('找不到「手術紀錄」選單'); safeClick(a, '手術紀錄'); },
  });
  steps.push({
    id: 'reports', label: '一般報告',
    ready: () => !!activeRoot(document).querySelector('#reslist'),
    capture(alias) {
      const list = parseReportList(document) || [];
      const since = dayCut(c.reportDays, new Date(), admitDate(alias));
      saveModule(alias, 'reports', { list: list.filter((r) => { const d = parseDT(r.date, ''); return d && d >= since; }), details: [] });
    },
    async after(alias) { await fetchReportDetails(alias, c); },
    trigger() { const a = menuLink('一般報告'); if (!a) throw new Error('找不到一般報告選單'); safeClick(a, '一般報告'); },
  });

  /* 出院病摘／門診紀錄／急診紀錄：清單裡日期最新的一篇，點開明細後解析（只讀） */
  const scrubDeep = (o, phi) => {
    if (typeof o === 'string') return scrubText(o, phi);
    if (Array.isArray(o)) return o.map((x) => scrubDeep(x, phi));
    if (o && typeof o === 'object') { const r = {}; for (const k of Object.keys(o)) r[k] = scrubDeep(o[k], phi); return r; }
    return o;
  };
  const listRows = (root, sels) => { for (const sel of sels) { const rs = [...root.querySelectorAll(sel)].filter((tr) => tr.querySelector('a')); if (rs.length) return rs; } return []; };
  const openLatest = async (rows, linkOf, boxSel, label) => openRow(latestRow(rows, (r) => dateIn(norm(r.textContent))), linkOf, boxSel, label);
  const openRow = async (tr, linkOf, boxSel, label) => {
    const a = tr && linkOf(tr);
    if (!a) return null;
    const box = () => activeRoot(document).querySelector(boxSel);
    const before = norm(box() ? box().textContent : '');
    safeClick(a, label);
    let got = await waitFor(() => { const t = norm(box() ? box().textContent : ''); return t && t !== before ? t : null; }, 8000, 300);
    if (!got && before.length > 50) got = before; // 畫面上本來就是這一篇
    if (!got) return null;
    await waitStable(() => norm(box() ? box().textContent : ''), 500, 3000, 150);
    return { tr, box: box() };
  };
  steps.push({
    id: 'discharge', label: '出院病摘（最近幾篇）',
    ready: () => !!activeRoot(document).querySelector('#dislist'),
    capture() {},
    async after(alias) {
      const rows = listRows(activeRoot(document), ['#dislist tr']);
      const dated = rows.map((tr) => ({ tr, d: dateIn(norm(tr.textContent)) })).filter((x) => x.d).sort((x, y) => (x.d < y.d ? 1 : -1));
      const want = dated.slice(0, Math.max(1, cfg().dischargeN || 1)); // 新到舊，A／B＝1 篇，C 可自選
      let d = null;
      for (const w of want) {
        const r = await openRow(w.tr, (tr) => tr.querySelector('a'), '#disdetail', '出院病摘明細');
        if (!r) { if (!d) throw new Error('出院病摘內文沒有出現'); continue; }
        const pre = r.box.querySelector('pre');
        const x = parseDischarge(pre ? pre.textContent : r.box.innerText || '');
        x.dept = dcDept(r.tr.cells && r.tr.cells[1] ? r.tr.cells[1].textContent : ''); // 住/離院科別（顯示在住院天數旁）
        if (!d) { d = x; d.others = []; } else d.others.push(x);
      }
      if (!d) throw new Error('出院病摘內文沒有出現');
      saveModule(alias, 'discharge', scrubDeep(d, phiFromTitle()));
    },
    trigger() { const a = menuLink('出院病摘'); if (!a) throw new Error('找不到「出院病摘」選單'); safeClick(a, '出院病摘'); },
  });
  /* 住院病摘（入院時寫的 ADMISSION NOTE，一次入院一篇）：清單長得和出院病摘一樣，但畫面元素 id 沒親眼確認過，所以用「id 以 list／detail 結尾、排除已知的別頁」去找。
   * 放在出院病摘之後：如果最新一篇住院病摘的入院日期，就是剛讀到的最新出院病摘的入院日期（同一次入院），出院病摘已經涵蓋，就不再讀。 */
  const ID_OTHER = /^(dislist|disdetail|opdlist|opddetail|erlist|erndetail|ernlist|reslist|createListTable)$/i;
  const adList = (root) => {
    { const el = root.querySelector('#admlist'); if (el) { const rows = [...el.querySelectorAll('tr')].filter((tr) => tr.querySelector('a') && datesIn(norm(tr.textContent)).length); if (rows.length) return { el, rows }; } } // 實測：清單 #admlist（住院日期｜科別），內文 #admnote > fieldset > pre
    return null;
  };
  const adBoxSel = (root) => { if (root.querySelector('#admnote')) return '#admnote'; const el = null; return el ? '#' + (window.CSS && CSS.escape ? CSS.escape(el.id) : el.id) : ''; };
  steps.push({
    id: 'admission', label: '住院病摘',
    ready: () => { const r = activeRoot(document); return !!r.querySelector('#admnote') && !!adList(r); }, // 只認「入院病摘清單」#admlist＋內文區 #admnote（以前用通用偵測，前一頁（一般報告）的清單就被當成已就緒，選單根本沒點）
    capture() {},
    async after(alias) {
      const root = activeRoot(document);
      const L = adList(root);
      if (!L) throw new Error('住院病摘清單沒有出現');
      const dated = L.rows.map((tr) => ({ tr, ds: datesIn(norm(tr.textContent)) })).sort((x, y) => (x.ds[0] < y.ds[0] ? 1 : -1));
      const latest = dated[0];
      const dc = getData(alias).modules.discharge;
      const runTs = (GM_getValue('hwh:run', null) || { ts: 0 }).ts;
      if (runOn('discharge') && dc && dc.ts >= runTs && dc.admit && latest.ds.includes(dc.admit)) { saveModule(alias, 'admission', { skip: 'same', admit: dc.admit }); return; }
      const sel = adBoxSel(root);
      if (!sel) throw new Error('找不到住院病摘內文區');
      const r = await openRow(latest.tr, (tr) => tr.querySelector('a'), sel, '住院病摘明細');
      if (!r) throw new Error('住院病摘內文沒有出現');
      const pre = r.box.querySelector('pre');
      const x = parseAdmission(pre ? pre.textContent : r.box.innerText || '');
      if (!Object.keys(x.sec).length) throw new Error('住院病摘解析不到內容');
      if (runOn('discharge') && dc && dc.ts >= runTs && dc.admit && x.admit === dc.admit) { saveModule(alias, 'admission', { skip: 'same', admit: dc.admit }); return; } // 清單上看不出入院日期時，讀完內文再核對一次
      saveModule(alias, 'admission', scrubDeep(x, phiFromTitle()));
    },
    trigger() { const a = menuLink('住院病歷') || menuLink('住院病摘'); if (!a) throw new Error('找不到「住院病歷」選單'); safeClick(a, a.textContent.trim() === '住院病摘' ? '住院病摘' : '住院病歷'); }, // 選單實際叫「住院病歷」（住院資訊底下），清單標題才是「入院病摘清單」
  });
  steps.push({
    id: 'opd', label: '門診紀錄（最近一篇）',
    ready: () => !!activeRoot(document).querySelector('#opdlist'),
    capture() {},
    async after(alias) {
      const rows = listRows(activeRoot(document), ['#opdlist tr']);
      const r = await openLatest(rows, (tr) => [...tr.querySelectorAll('a')].find((x) => !/pdf\.cfm/.test(x.getAttribute('href') || '')), '#opddetail', '門診明細');
      if (!r) throw new Error('門診內文沒有出現');
      const cells = [...r.tr.cells].map((x) => norm(x.textContent));
      const o = parseOpdDetail(r.box);
      o.dept = opdDept(cells[3] || '');
      o.hist = opdHistory(rows.map((tr) => [...tr.cells].map((x) => norm(x.textContent))), new Date(), 365); // 近一年各科看診次數（清單全部列）
      if (!o.date) o.date = (cells[0] || '').slice(0, 10);
      // 每個看過的科（近一年）各抓最新一筆內文：同科只抓一次，已抓的最新一筆那科略過，最多 8 科
      if (runOn('opdAll')) {
        const lim = Date.now() - 365 * 86400000;
        const byDept = {};
        for (const tr of rows) {
          const c = [...tr.cells].map((x) => norm(x.textContent));
          const d = dateIn(c[0]);
          if (!d || !(new Date(d.replace(/\//g, '-') + 'T00:00:00').getTime() >= lim)) continue;
          const dp = opdDept(c[3] || '') || '未註明科別';
          if (dp === o.dept) continue;
          if (!byDept[dp] || d > byDept[dp].d) byDept[dp] = { dp, d, tr };
        }
        o.others = [];
        for (const e of Object.values(byDept).sort((x, y) => (x.d < y.d ? 1 : -1)).slice(0, 8)) {
          const rr = await openRow(e.tr, (tr) => [...tr.querySelectorAll('a')].find((x) => !/pdf\.cfm/.test(x.getAttribute('href') || '')), '#opddetail', '門診明細');
          if (!rr) continue;
          const oo = parseOpdDetail(rr.box);
          o.others.push({ dept: e.dp, date: oo.date || e.d, vit: oo.vit, soap: oo.soap, meds: oo.meds, orders: oo.orders });
        }
      }
      saveModule(alias, 'opd', scrubDeep(o, phiFromTitle()));
    },
    trigger() { const a = menuLink('門診紀錄'); if (!a) throw new Error('找不到「門診紀錄」選單'); safeClick(a, '門診紀錄'); },
  });
  steps.push({
    id: 'er', label: '急診紀錄（最近一篇）',
    ready: () => !!activeRoot(document).querySelector('#ernlist, #ern table'),
    capture() {},
    async after(alias) {
      const rows = listRows(activeRoot(document), ['#ernlist tr', '#ern tr']);
      const r = await openLatest(rows, (tr) => tr.querySelector('a'), '#erndetail', '急診明細');
      if (!r) throw new Error('急診內文沒有出現');
      const o = parseErDetail(r.box);
      o.date = dateIn(norm(r.tr.cells[0] ? r.tr.cells[0].textContent : ''));
      saveModule(alias, 'er', scrubDeep(o, phiFromTitle()));
    },
    trigger() { const a = menuLink('急診紀錄'); if (!a) throw new Error('找不到「急診紀錄」選單'); safeClick(a, '急診紀錄'); },
  });
  return steps;
}

async function fetchReportDetails(alias, c) {
  const phi = phiFromTitle();
  const re = new RegExp(c.detailRe, 'i');
  const skipSpec = new RegExp(c.detailSkipSpec, 'i');
  const keepName = new RegExp(c.detailKeepRe, 'i');
  const since = dayCut(c.reportDays, new Date(), admitDate(alias));
  const table = activeRoot(document).querySelector('#reslist');
  if (!table) return;
  const { headers } = readTable(table);
  const iD = colIndex(headers, '報告日期');
  const iN = colIndex(headers, '項目名稱');
  const iSp = colIndex(headers, '檢體名稱');
  const cand = [...table.rows].filter((tr) => {
    const cells = [...tr.cells].map((x) => norm(x.textContent));
    const d = parseDT(cells[iD] || '', '');
    return d && d >= since && re.test(cells[iN] || '') && (!skipSpec.test(cells[iSp] || '') || keepName.test(cells[iN] || '')) && tr.querySelector('a');
  }).slice(0, c.detailMax);
  const details = [];
  for (const tr of cand) {
    const box = () => activeRoot(document).querySelector('#RSCONTENT');
    const before = norm(box() ? box().textContent : '');
    const a = tr.querySelector('a');
    const cells = [...tr.cells].map((x) => norm(x.textContent));
    try { safeClick(a, '報告連結'); } catch (e) { continue; }
    const got = await waitFor(() => { const t = norm(box() ? box().textContent : ''); return t && t !== before ? t : null; }, 6000, 300);
    if (got) details.push({ name: cells[iN], date: fmtD(parseDT(cells[iD], '') || new Date()), text: scrubText(reflow((reportText(box()) || got).split('\n')), phi).slice(0, 2500) });
  }
  const m = getData(alias).modules.reports || { list: [] };
  saveModule(alias, 'reports', { list: m.list, details });
}

const QKEY = 'hwh:q';
const loadQ = () => { try { return JSON.parse(sessionStorage.getItem(QKEY) || 'null'); } catch (e) { return null; } };
const saveQ = (q) => sessionStorage.setItem(QKEY, JSON.stringify(q));
const clearQ = () => sessionStorage.removeItem(QKEY);

async function runQueue(ui, alias) {
  let q = loadQ();
  if (!q || !q.active) return;
  if (Date.now() - q.ts > 10 * 60 * 1000) { clearQ(); ui.status('收集逾時，已停止'); return; }
  const c = cfg();
  const steps = emrSteps(c);
  for (;;) {
    q = loadQ();
    if (!q || !q.active) return;
    const step = steps.find((s) => s.id === q.order[q.i]);
    if (!step && !q.retried) {
      q.retried = true; saveQ(q);
      GM_setValue('hwh:t:main', Date.now());
      ui.status('檢查子頁是否都抓到…');
      const SUB = Object.fromEntries(Object.entries({ orders: '檢查驗醫囑', treat: '治療處置', meds: '住院處方', notes: '病程紀錄' }).filter(([k]) => runOn(k)));
      // 子頁「有結果」＝抓到新資料、回報了錯誤、或寫了「處理完了」記號；全部有結果就立刻結束（每 0.2 秒看一次）。
      // 子頁開出來之後會留下「已開始」記號：沒開始的子頁（分頁沒開出來）超過 8 秒就立刻補點一次，再 8 秒還是沒開就放棄；已開始的最多等 35 秒（它自己有逾時）。整段最多 45 秒。
      const runTs = (GM_getValue('hwh:run', null) || { ts: 0 }).ts;
      const settled = (k) => { const m = getData(alias).modules[k]; if (m && m.ts >= runTs) return true; if (GM_getValue('hwh:fin:' + k, 0) >= runTs) return true; const e = GM_getValue('hwh:err:' + ERR_ROUTE[k], null); return !!(e && e.t >= runTs); };
      const startedAt = (k) => { const v = GM_getValue('hwh:subStart:' + k, 0); return v >= runTs ? v : 0; };
      const reclicked = new Set(); const gaveUp = new Set();
      const t0 = Date.now();
      for (;;) {
        const pend = Object.keys(SUB).filter((k) => !settled(k) && !gaveUp.has(k));
        if (!pend.length || Date.now() - t0 > 45000) break;
        for (const k of pend) {
          const st = startedAt(k);
          if (st) { if (Date.now() - st > 35000) gaveUp.add(k); continue; }
          const ca = GM_getValue('hwh:sub:' + k, 0) || t0;
          if (Date.now() - ca <= 8000) continue;
          if (!reclicked.has(k)) {
            reclicked.add(k);
            const b = [...document.querySelectorAll('input[type=button],input[type=submit]')].find((x) => norm(x.value) === SUB[k] && x.closest('form'));
            if (b) { markSub(SUB[k]); try { safeClick(b, SUB[k]); } catch (e) { /* 略過 */ } ui.status('補抓：' + SUB[k]); } else gaveUp.add(k);
          } else gaveUp.add(k);
        }
        await sleep(200);
      }
      const miss = Object.keys(SUB).filter((k) => !settled(k));
      if (miss.length) { q = loadQ() || q; q.failed = (q.failed || []).concat(miss.map((k) => SUB[k] + '（沒抓到）')); saveQ(q); }
      GM_setValue('hwh:t:subs', Date.now());
      continue;
    }
    if (!step) { clearQ(); ui.status('收集完成' + (q.failed && q.failed.length ? '；略過：' + q.failed.join('、') : '') + '\n' + (ui.nisMsg || '') + (runOn('nursing') || runOn('nis') || runOn('nurseAdm') ? 'NIS 的 I/O 與護理紀錄結果請看 NIS 視窗面板。' : '') + '\n' + timingLine()); if (!(await batchFinish(ui, alias))) await autoSend(ui, alias); return; }
    ui.status((ui.nisMsg || "") + `收集中…（${q.i + 1}/${q.order.length}）${step.label}`);
    if (step.exec) { await step.exec(); q.i++; saveQ(q); continue; }
    const ready = await waitFor(() => step.ready(), 1500, 250);
    if (ready) {
      try { step.capture(alias); } catch (e) { (q.failed = q.failed || []).push(step.label); }
      q.i++; saveQ(q);
      if (step.after) { try { await step.after(alias); } catch (e) { if (step.id === 'admission') { q = loadQ() || q; (q.failed = q.failed || []).push(step.label + '（' + String((e && e.message) || e).slice(0, 24) + '）'); saveQ(q); } /* 其他步驟的內文為選配 */ } }
      continue;
    }
    q.tries = q.tries || {};
    q.tries[step.id] = (q.tries[step.id] || 0) + 1;
    if (q.tries[step.id] > 2) { (q.failed = q.failed || []).push(step.label); q.i++; saveQ(q); continue; }
    saveQ(q);
    try { await step.trigger(); } catch (e) { (q.failed = q.failed || []).push(step.label); q.i++; saveQ(q); continue; }
    // 有些環境點選單是頁面內載入、不會整頁重新載入：在同一頁等內容出現；若是整頁重新載入，腳本會在新頁面接續
    const got = await waitFor(() => step.ready(), 15000, 400);
    if (got) continue;
    if (/login|signOn/i.test(location.pathname + location.hostname)) { clearQ(); ui.status('登入已逾時，請重新登入後再按「收集」'); return; }
    if (q.tries[step.id] >= 2) { (q.failed = q.failed || []).push(step.label); q.i++; saveQ(q); continue; }
    ui.status(`「${step.label}」沒有載入內容（可能登入逾時或伺服器沒回應），重試一次…`);
    continue;
  }
}

/* 「連結NIS」每一次住院一顆：優先選「離院日期」是空白的（目前住院中），都有離院就選住院日期最新的 */
function pickNisButton() {
  const btns = [...document.querySelectorAll('input[type=button]')].filter((x) => norm(x.value) === '連結NIS' && x.offsetParent !== null);
  if (!btns.length) return null;
  const rows = btns.map((b) => {
    const tr = b.closest('tr');
    const tbl = b.closest('table');
    const hs = tbl ? [...tbl.querySelectorAll('th')].map((h) => norm(h.textContent)) : [];
    const cells = tr ? [...tr.cells].map((c) => norm(c.textContent)) : [];
    const iIn = hs.findIndex((h) => h.includes('住院日期'));
    const iOut = hs.findIndex((h) => h.includes('離院日期'));
    return { b, adm: iIn >= 0 ? cells[iIn] || '' : '', out: iOut >= 0 ? cells[iOut] || '' : null };
  });
  const open = rows.filter((r) => r.out === '');
  if (open.length) return { b: open.sort((x, y) => (x.adm < y.adm ? 1 : -1))[0].b, why: '住院中', n: btns.length };
  return { b: rows.sort((x, y) => (x.adm < y.adm ? 1 : -1))[0].b, why: '最近一次住院', n: btns.length };
}

function openNis() {
  const pick = pickNisButton();
  if (!pick) return false;
  GM_setValue('hwh:autoNis', Date.now());
  safeClick(pick.b, '連結NIS'); // 必須在使用者按鈕的同一個事件內執行，瀏覽器才不會擋彈出視窗
  return `（${pick.n} 筆住院，已選「${pick.why}」）`;
}

/* 瀏覽器只允許「真人點擊」之後開彈出視窗：沒有點擊就被擋時，等使用者下一次真的點擊，就在那個點擊事件裡補開 */
function armOnClick(fn) {
  const h = (e) => {
    if (!e.isTrusted) return;
    document.removeEventListener('click', h, true);
    try { fn(); } catch (err) { /* 面板會顯示結果 */ }
  };
  document.addEventListener('click', h, true);
}

async function startQueue(ui, alias) {
  applyRun(curMode());
  const adm = parseAdmitStart(document); // 本次入院時間（首頁就診紀錄）；「整個住院」窗口用
  const bn = parseBanner(document); // 頁面最上面綠色橫幅：年齡、科別代碼（不讀姓名／病歷號／生日）
  const admDept = bn.dept || parseAdmitDept(document); // 本次住院科別（如 GYN）：橫幅優先，抓不到再用就診紀錄；顯示在手機查房卡的病人下拉選單最前面
  if (adm || admDept || bn.age) saveModule(alias, 'admit', { start: adm || '', dept: admDept || '', age: bn.age || '' });
  const c = cfg();
  let nisMsg = '';
  const wantNis = runOn('nursing') || runOn('nis') || runOn('nurseAdm');
  try {
    if (!wantNis) throw Object.assign(new Error('這個套餐沒有勾 NIS 項目，不開 NIS 視窗'), { skip: true });
    // 「連結NIS」鈕在「護理紀錄」分頁裡：本頁還沒開過這個分頁就先開（選單項目，和開手術紀錄一樣只是顯示頁面）
    if (!pickNisButton()) {
      const a = menuLink('護理紀錄');
      if (a) { ui.status('開啟護理紀錄分頁（取得「連結NIS」鈕）…'); safeClick(a, '護理紀錄'); await waitFor(() => pickNisButton(), 8000, 100); }
    }
    const r = openNis();
    nisMsg = r ? '已開啟 NIS 視窗' + r + '；' : '本頁沒有「連結NIS」鈕（選單找不到「護理紀錄」或分頁沒載入）；';
  } catch (e) { nisMsg = e.skip ? '' : 'NIS：' + e.message + '；'; }
  ui.nisMsg = nisMsg;
  if (nisMsg.startsWith('已開啟')) {
    setTimeout(() => {
      const stamp = GM_getValue('hwh:autoNis', 0);
      if (stamp) {
        ui.nisMsg = 'NIS 視窗沒有開出來（瀏覽器擋了沒有點擊的彈窗）：在此頁任意處點一下，我會立刻重開；';
        // 點下去前如果 NIS 視窗其實已經開好了（旗標被它清掉），就不要再開第二個
        armOnClick(() => { if (GM_getValue('hwh:autoNis', 0) !== stamp) { ui.nisMsg = 'NIS 視窗已開啟；'; return; } const r = openNis(); ui.nisMsg = r ? '已開啟 NIS 視窗' + r + '；' : 'NIS：本頁沒有「連結NIS」鈕；'; });
      }
    }, 7000);
  }
  const order = emrSteps(c).filter((s) => s.id === 'subs' ? ['orders', 'treat', 'meds', 'notes'].some(runOn) : runOn(stepItem(s.id))).map((s) => s.id);
  try { sessionStorage.removeItem('hwh:lastSig'); } catch (e) { /* ignore */ }
  saveQ({ active: true, ts: Date.now(), i: 0, order, tries: {}, failed: [] });
  return runQueue(ui, alias);
}

function panelInfo() {
  const act = document.querySelector('#tabs .ui-tabs-active');
  const label = act ? norm(act.textContent) : '目前頁面';
  const panels = [...document.querySelectorAll('#tabs > div')].filter((p) => p.getAttribute('aria-hidden') !== 'true' && p.id !== 'tabs-1');
  const panel = panels[panels.length - 1] || document.querySelector('#tabs-1');
  if (!panel) return { label, text: '' };
  const text = panelLines(panel).join('\n');
  return { label, text };
}

// 頁面文字：把下拉選單的選項（時間範圍、部科、印表機…幾百行）濾掉，只留真正的內容
function panelLines(panel) {
  const opts = new Set([...panel.querySelectorAll('select option')].map((o) => norm(o.textContent)).filter(Boolean));
  return (panel.innerText || panel.textContent || '').split('\n').map((l) => l.trim()).filter((l) => l && !opts.has(norm(l)));
}
function snapshotPage(alias) {
  const act = document.querySelector('#tabs .ui-tabs-active');
  const label = act ? norm(act.textContent) : '目前頁面';
  const panels = [...document.querySelectorAll('#tabs > div')].filter((p) => p.getAttribute('aria-hidden') !== 'true' && p.id !== 'tabs-1');
  const panel = panels[panels.length - 1] || document.querySelector('#tabs-1');
  if (!panel) throw new Error('找不到可擷取的內容');
  let text = panelLines(panel).join('\n');
  text = scrubText(text, phiFromTitle()).slice(0, 6000);
  const ex = getData(alias).modules.extra || { pages: [] };
  const pages = ex.pages.filter((p) => p.label !== label);
  pages.push({ label, text });
  saveModule(alias, 'extra', { pages });
  return label;
}

/* 傳到手機：依下拉選單的方式（QR code 顯示畫面／上傳加密到 Google Sheet） */
async function sendToPhone(ui, alias) {
  if (GM_getValue('hwh:xfer', 'qr') === 'cloud') {
    if (!cloudReady()) { ui.status('尚未設定雲端傳送，請先完成設定'); showCloudOverlay(alias); return; }
    ui.status('加密並上傳中…');
    await cloudUpload(alias);
    ui.status(`已上傳 ${alias}（加密），不會自動刪除（手機上按「刪除這位病人」才會刪）；手機按「同步」`);
  } else {
    await showQrOverlay(alias);
  }
}
/* NIS 那兩項（護理紀錄、I/O）這一次收集「有結果了」：都抓到新資料，或 NIS 視窗已經回報失敗（不用再空等到逾時） */
function nisSettled(alias, run, need) {
  // 每一項：抓到新資料，或那個視窗已經寫了「處理完了」記號（抓失敗、沒資料也算），都不必再等
  if (need.every((k) => { const m = getData(alias).modules[k]; return (m && m.ts >= run.ts) || GM_getValue('hwh:fin:' + k, 0) >= run.ts; })) return true;
  const e = GM_getValue('hwh:err:nis', null);
  return !!(e && e.t >= run.ts && Date.now() - e.t > 15000); // 失敗之後 15 秒內 NIS 視窗都沒有新動靜，才當作真的失敗（失敗後它還可能繼續抓別項）
}
/* 收集完自動傳送：等 NIS 那兩項（護理紀錄、I/O）也寫進來（最多 90 秒）再傳；同一次收集只傳一次 */
async function autoSend(ui, alias) {
  if (!GM_getValue('hwh:xferAuto', false)) return;
  const run = GM_getValue('hwh:run', null);
  if (!run || GM_getValue('hwh:xferDone', 0) === run.ts) return;
  const need = ['nursing', 'nis', 'nurseAdm'].filter((k) => run.on[k] !== false);
  ui.status((ui.statusText() || '') + '\n等 NIS 資料後自動傳送…');
  await waitFor(() => nisSettled(alias, run, need), 90000, 400);
  ui.status(String(ui.statusText() || '').replace(/\n計時[\s\S]*$/, '') + '\n' + timingLine());
  GM_setValue('hwh:xferDone', run.ts);
  try { await sendToPhone(ui, alias); } catch (e) { ui.status('自動傳送失敗：' + (e && e.message ? e.message : e)); }
}

/* ===== 共用面板元件（病人頁與病人清單頁長得一樣） ===== */
function addPresetSelect(ui) {
  const sel = document.createElement('select');
  for (const m of Object.keys(PRESET_DEF)) { const o = document.createElement('option'); o.value = m; o.textContent = PRESET_DEF[m].label; sel.appendChild(o); }
  sel.value = curMode();
  sel.style.cssText = 'margin:2px 4px 2px 0;font-size:12px;';
  ui.el(sel);
  return sel;
}
function addItemsPanel(ui, sel, refresh) {
  // ---- 收集項目（點開才展開）：每項可勾選要不要抓、有時間窗的可改長度；改動只記在這個套餐 ----
  const det = document.createElement('details');
  det.style.cssText = 'margin:3px 0;font-size:12px;';
  const sm = document.createElement('summary');
  sm.textContent = '收集項目';
  sm.style.cssText = 'cursor:pointer;color:#2b6cb0;';
  const itemBox = document.createElement('div');
  itemBox.style.cssText = 'margin:3px 0 0 4px;';
  det.append(sm, itemBox);
  const saveUser = (mode, on, win) => GM_setValue('hwh:preset:' + mode, { on, win });
  const drawItems = () => {
    const mode = sel.value;
    const p = presetFor(mode);
    itemBox.textContent = '';
    for (const [id, label, wkey, unit, subItem] of ITEMS) {
      const row = document.createElement('div');
      row.style.cssText = 'display:flex;align-items:center;gap:4px;padding:1px 0;';
      const cb = document.createElement('input');
      cb.type = 'checkbox'; cb.checked = p.on[id] !== false;
      cb.onchange = () => { p.on[id] = cb.checked; saveUser(mode, p.on, p.win); };
      const lb = document.createElement('span');
      lb.textContent = label; lb.style.cssText = 'flex:1;min-width:0;';
      if (subItem) {
        const cb2 = document.createElement('input');
        cb2.type = 'checkbox'; cb2.checked = p.on[subItem[0]] !== false; cb2.style.marginLeft = '6px';
        cb2.onchange = () => { p.on[subItem[0]] = cb2.checked; saveUser(mode, p.on, p.win); };
        lb.append(cb2, document.createTextNode(subItem[1]));
      }
      // 右側固定寬度的「數字＋單位」欄，每列都留位置，才會上下對齊
      const rt = document.createElement('span');
      rt.style.cssText = 'display:flex;align-items:center;justify-content:flex-end;gap:2px;width:74px;flex:none;';
      if (wkey) {
        const zero = /(hours|days)$/i.test(wkey);
        const n = document.createElement('input');
        n.type = 'number'; n.min = zero ? '0' : '1'; n.value = String(p.win[wkey]); n.style.cssText = 'width:44px;font-size:12px;text-align:right;';
        if (zero) n.title = '0＝不設限（生命徵象、報告、護理從入院時間算起）';
        n.onchange = () => { const v = parseInt(n.value, 10); if (v > 0 || (zero && v === 0)) { p.win[wkey] = v; saveUser(mode, p.on, p.win); } else n.value = String(p.win[wkey]); };
        const u = document.createElement('span'); u.textContent = unit; u.style.cssText = 'width:22px;text-align:left;';
        rt.append(n, u);
      }
      row.append(cb, lb, rt);
      itemBox.appendChild(row);
    }
    const tip = document.createElement('div');
    tip.textContent = 'hr／天 填 0＝不設限（生命徵象、報告、護理從入院時間算起）。一般報告的「天」是日曆日：1＝今天＋昨天，2＝到前天。';
    tip.style.cssText = 'color:#777;font-size:11px;margin-top:2px;';
    itemBox.appendChild(tip);
    const reset = document.createElement('button');
    reset.textContent = '還原此套餐預設';
    reset.style.cssText = 'margin-top:3px;font-size:11px;cursor:pointer;';
    reset.onclick = () => { GM_deleteValue('hwh:preset:' + mode); drawItems(); if (refresh) refresh(); };
    itemBox.appendChild(reset);
  };
  sel.onchange = () => { GM_setValue('hwh:mode', sel.value); drawItems(); if (refresh) refresh(); };
  drawItems();
  ui.el(det);
}
function addXferControls(ui, onSend) {
  // ---- 傳到手機：方式用下拉選（QR code／雲端），可勾「收集完自動傳送」 ----
  const xs = document.createElement('select');
  for (const [v, t] of [['qr', 'QR code'], ['cloud', 'Google Sheet 雲端']]) { const o = document.createElement('option'); o.value = v; o.textContent = t; xs.appendChild(o); }
  xs.value = GM_getValue('hwh:xfer', 'qr');
  xs.style.cssText = 'margin:2px 4px 2px 0;font-size:12px;';
  xs.onchange = () => GM_setValue('hwh:xfer', xs.value);
  ui.el(xs);
  ui.button('傳送', onSend);
  const labA = document.createElement('label');
  labA.style.cssText = 'display:block;margin-top:2px;font-size:12px;';
  const cbA = document.createElement('input');
  cbA.type = 'checkbox'; cbA.checked = !!GM_getValue('hwh:xferAuto', false);
  cbA.onchange = () => GM_setValue('hwh:xferAuto', cbA.checked);
  labA.append(cbA, document.createTextNode(' 收集完自動傳送（依上面選的方式）'));
  ui.el(labA);
}

/* ===== 批次收集：在「病人清單」頁（依主治醫師或病房查詢的結果）一次收集多位病人 =====
   做法：依序用新分頁開每位病人的病歷頁（和你自己點「查詢」連結一樣，只是自動），到了就跑一次「收集」，抓完（含 NIS）把結果記起來、
   開下一位並關掉自己。全部資料都留在這台電腦的 Tampermonkey 儲存區，和單人收集一樣。 */
const BATCH_KEY = 'hwh:batch';
const batchGet = () => { const b = GM_getValue(BATCH_KEY, null); return b && b.active ? b : null; };
function batchHere() { // 這個病人頁是不是批次裡「輪到的那位」
  const b = batchGet();
  const it = b && b.items[b.i];
  return it && it.histno === getParam('histno') ? b : null;
}
function batchStart(items, mode) {
  GM_setValue(BATCH_KEY, { active: true, ts: Date.now(), mode, xfer: !!GM_getValue('hwh:xferAuto', false) && GM_getValue('hwh:xfer', 'qr') === 'cloud' && cloudReady(), items: items.map((x) => ({ alias: x.alias, bed: x.bed, histno: x.histno, url: new URL('qemr.cfm?action=findEmr&histno=' + x.histno, location.href).href })), i: 0, results: {} });
  GM_deleteValue('hwh:batchStarted');
  const b = batchGet();
  GM_openInTab(b.items[0].url, { active: true, insert: true });
}
async function batchAdvance(ui, alias, ok, why) {
  const b = batchHere();
  if (!b) return;
  const it = b.items[b.i];
  if (ok && b.xfer) { try { await cloudUpload(alias); } catch (e) { ok = true; why = '已收集，但上傳雲端失敗：' + (e && e.message ? e.message : e); } }
  b.results[it.bed] = ok ? (why || 'ok') : '✘ ' + (why || '失敗');
  b.i++;
  if (b.i < b.items.length) {
    GM_setValue(BATCH_KEY, b);
    ui.status(`批次 ${b.i}/${b.items.length} 完成，開啟下一位…`);
    GM_openInTab(b.items[b.i].url, { active: true, insert: true });
    setTimeout(() => { try { window.close(); } catch (e) { /* 關不掉就留著 */ } }, 1500);
  } else {
    b.active = false; b.doneAt = Date.now();
    GM_setValue(BATCH_KEY, b);
    ui.status(`批次完成：${b.items.length} 位。請回到「病人清單」分頁看結果；這個分頁可以關掉。`);
  }
}
async function batchRun(ui, alias, b) { // 輪到這位：跑一次收集，等 NIS，回報
  if (GM_getValue('hwh:batchStarted', '') === b.items[b.i].histno) return; // 頁面整頁重新載入時不要重跑（佇列自己會接續）
  GM_setValue('hwh:batchStarted', b.items[b.i].histno);
  GM_setValue('hwh:mode', b.mode);
  ui.status(`批次 ${b.i + 1}/${b.items.length}：${alias}（請不要操作這台電腦）`);
  setTimeout(() => { const cur = batchHere(); if (cur && cur.i === b.i) batchAdvance(ui, alias, false, '逾時（超過 8 分鐘）'); }, 8 * 60 * 1000); // 看門狗：卡住就換下一位
  try {
    await startQueue(ui, alias);
    const still = batchHere(); // 正常結束時 batchFinish 已經前進；還在原地且佇列已清掉＝中途出錯離開
    if (still && still.i === b.i && !loadQ()) await batchAdvance(ui, alias, false, '收集中斷（' + (ui.statusText() || '').split('\n')[0].slice(0, 40) + '）');
  } catch (e) { await batchAdvance(ui, alias, false, e && e.message ? e.message : String(e)); }
}
async function batchFinish(ui, alias) { // runQueue 結束時呼叫：等 NIS 兩項寫進來（最多 90 秒；彈窗被擋就不等）再前進
  const b = batchHere();
  if (!b) return false;
  const run = GM_getValue('hwh:run', null) || { ts: 0, on: {} };
  const need = ['nursing', 'nis', 'nurseAdm'].filter((k) => run.on[k] !== false);
  const t0 = Date.now();
  const blocked = () => GM_getValue('hwh:autoNis', 0) && Date.now() - GM_getValue('hwh:autoNis', 0) > 12000;
  if (need.length) await waitFor(() => nisSettled(alias, run, need) || blocked(), 90000, 400);
  const miss = need.filter((k) => { const m = getData(alias).modules[k]; return !(m && m.ts >= run.ts); });
  void t0;
  await batchAdvance(ui, alias, true, miss.length ? '已收集（NIS 未取得：' + (blocked() ? '彈出視窗被擋，請先允許此網站的彈出視窗' : '逾時') + '）' : 'ok');
  return true;
}
async function listPage() {
  if (window.top !== window) return;
  const ui = makePanel('查房小幫手 病人清單');
  const skip = new Set(); // 不收集的床號（列表上取消勾選）
  let srcSel = null;
  let sig = '';
  const all = () => parsePatientList(document);
  const cur = () => { const a = all(); const want = srcSel ? srcSel.value : 'own'; return a.filter((x) => x.src === want); };
  const bstate = (b, it) => (b.results[it.bed] === undefined ? (b.active && b.items[b.i] === it ? '…收集中' : '·') : b.results[it.bed] === 'ok' ? '✔' : String(b.results[it.bed]).startsWith('✘') ? b.results[it.bed] : '✔ ' + b.results[it.bed]);
  const rowsBox = document.createElement('div');
  rowsBox.style.cssText = 'margin-top:4px;font-size:12px;max-height:260px;overflow:auto;';
  const mode = () => (GM_getValue(BATCH_KEY, null) || {}).mode || curMode();
  const hasData = (alias) => Object.keys(getData(alias).modules).length > 0;
  const drawRows = () => {
    const items = cur();
    const b = GM_getValue(BATCH_KEY, null);
    const s2 = items.map((x) => x.bed + skip.has(x.bed) + (b ? bstate(b, b.items.find((y) => y.bed === x.bed) || {}) : '') + hasData(x.alias)).join(',') + (srcSel ? srcSel.value : '');
    if (s2 === sig) return;
    sig = s2;
    rowsBox.textContent = '';
    for (const x of items) {
      const row = document.createElement('div');
      row.style.cssText = 'display:flex;align-items:center;gap:4px;padding:1px 0;border-bottom:1px solid #eee;';
      const cb = document.createElement('input');
      cb.type = 'checkbox'; cb.checked = !skip.has(x.bed);
      cb.onchange = () => { if (cb.checked) skip.delete(x.bed); else skip.add(x.bed); sig = ''; draw(); };
      const nm = document.createElement('span');
      nm.textContent = x.bed; nm.style.cssText = 'width:62px;flex:none;';
      const bi = b && b.items.find((y) => y.bed === x.bed);
      const st = document.createElement('span');
      st.textContent = bi ? bstate(b, bi) : (hasData(x.alias) ? '有資料' : '·'); st.style.cssText = 'flex:1;min-width:0;color:#555;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';
      row.append(cb, nm, st);
      const mk = (t, fn) => { const bt = document.createElement('button'); bt.textContent = t; bt.style.cssText = 'font-size:11px;padding:0 4px;cursor:pointer;'; bt.disabled = !hasData(x.alias); bt.onclick = async () => { try { await fn(); } catch (e) { ui.status('錯誤：' + (e && e.message ? e.message : e)); } }; row.appendChild(bt); };
      mk('複製', async () => { const p = packFor(x.alias, mode()); ui.status((await copyText(p)) ? `已複製 ${x.bed}（${p.length} 字）` : '複製失敗'); });
      mk('顯示', () => showCardOverlay(x.alias));
      mk('傳送', () => sendToPhone(ui, x.alias));
      rowsBox.appendChild(row);
    }
    if (!items.length) rowsBox.textContent = '（這個來源目前沒有病人）';
  };
  const draw = () => {
    const a = all();
    const own = a.filter((x) => x.src === 'own').length;
    const qr = a.filter((x) => x.src === 'query').length;
    if (srcSel) {
      const labels = { own: `所屬病人（${own}）`, query: `查詢結果（${qr}）` };
      for (const o of srcSel.options) o.textContent = labels[o.value];
    }
    const b = GM_getValue(BATCH_KEY, null);
    ui.list(b ? (b.active ? `批次進行中 ${Object.keys(b.results).length}/${b.items.length}（${b.items[b.i] ? b.items[b.i].bed : ''}）` : `批次已完成 ${Object.keys(b.results).length}/${b.items.length}`) : '');
    drawRows();
  };
  const sel = addPresetSelect(ui);
  srcSel = document.createElement('select');
  for (const v of ['own', 'query']) { const o = document.createElement('option'); o.value = v; srcSel.appendChild(o); }
  srcSel.style.cssText = 'margin:2px 4px 2px 0;font-size:12px;';
  srcSel.onchange = () => { sig = ''; draw(); };
  ui.el(srcSel);
  ui.button('收集', () => {
    const items = cur().filter((x) => !skip.has(x.bed));
    if (!items.length) throw new Error('沒有可收集的病人（所屬病人要等頁面載入完；或改選「查詢結果」）');
    if (batchGet() && !confirm('上一次批次還在進行中，要放棄並重新開始嗎？')) return;
    if (!confirm(`依序收集 ${items.length} 位病人（${PRESET_DEF[sel.value].label}）。\n每位會開新分頁自動收集，約 1～3 分鐘；進行中請不要操作這台電腦。\n病歷存取會在院內留下每位病人的瀏覽紀錄，確定要開始嗎？`)) return;
    GM_setValue('hwh:mode', sel.value);
    batchStart(items, sel.value);
    sig = ''; draw();
    ui.status(`已開始：${items.length} 位。第一位的分頁會自動開啟。`);
  });
  ui.button('停止', () => { const b = GM_getValue(BATCH_KEY, null); if (b) { b.active = false; GM_setValue(BATCH_KEY, b); } ui.status('已停止（正在跑的那一位會跑完）'); sig = ''; draw(); });
  addItemsPanel(ui, sel, null);
  const doneList = () => cur().filter((x) => hasData(x.alias));
  ui.button('複製', async () => {
    const l = doneList();
    if (!l.length) throw new Error('還沒有收集完成的病人');
    const text = l.map((x) => packFor(x.alias, sel.value)).join('\n\n---\n\n');
    ui.status((await copyText(text)) ? `已複製 ${l.length} 位（${text.length} 字）。請到 Claude 貼上。` : '複製失敗');
  });
  addXferControls(ui, async () => {
    const l = doneList();
    if (!l.length) throw new Error('還沒有收集完成的病人');
    if (GM_getValue('hwh:xfer', 'qr') !== 'cloud') { ui.status('QR code 一次只能傳一位，請用下面每位病人旁的「傳送」；要一次傳全部請改選 Google Sheet 雲端'); return; }
    if (!cloudReady()) { showCloudOverlay(''); return; }
    let n = 0;
    for (const x of l) { ui.status(`上傳 ${x.bed}（${++n}/${l.length}）…`); await cloudUpload(x.alias); }
    ui.status(`已上傳 ${l.length} 位（加密），手機按「同步」`);
  });
  ui.el(rowsBox);
  draw();
  setInterval(draw, 2000);
  // 所屬病人是頁面載入後才填進表格的：有了才預設選它，沒有就先看查詢結果
  let autoQ = false; // 8 秒內沒等到所屬病人而暫時切到查詢結果：之後所屬病人載入完，就自動切回來（使用者自己選過就不動）
  srcSel.addEventListener('change', () => { autoQ = false; });
  waitFor(() => all().some((x) => x.src === 'own'), 8000, 500).then((ok) => { if (!ok && all().some((x) => x.src === 'query')) { srcSel.value = 'query'; autoQ = true; } sig = ''; draw(); });
  setInterval(() => { if (autoQ && all().some((x) => x.src === 'own')) { autoQ = false; srcSel.value = 'own'; sig = ''; draw(); } }, 1500);
}

/* 收集時 HIS 自己的 DataTables 偶爾會跳「Incorrect column count」警告視窗（切換累積檢驗類型、表頭和資料欄數暫時不一致）：
 * 這是 alert，會卡住頁面直到按確定。這裡把它改成不跳視窗（只留 console），只影響警告顯示，不改任何資料。 */
function quietDataTables() {
  const code = "try{var d=window.jQuery&&window.jQuery.fn&&window.jQuery.fn.dataTable;if(d&&d.ext)d.ext.errMode='none';}catch(e){}"
    + "try{if(!window.__hwhAlert){window.__hwhAlert=1;var a=window.alert;window.alert=function(m){if(/^DataTables warning/.test(String(m))){console.warn(m);return;}return a.apply(this,arguments);};}}catch(e){}";
  try { const W = typeof unsafeWindow !== 'undefined' ? unsafeWindow : null; if (W) { (new W.Function(code))(); return; } } catch (e) { /* 改用下面的內嵌 script */ }
  try { const el = document.createElement('script'); el.textContent = code; (document.head || document.documentElement).appendChild(el); el.remove(); } catch (e) { /* 頁面不允許就算了 */ }
}

async function emrPage() {
  const menu = await waitFor(() => document.querySelector('#menu'), 8000);
  if (!menu) return; // 不是病人頁（例如查詢頁）
  if (window.top !== window) return; // 內嵌框架不處理，避免覆蓋目前病人
  quietDataTables(); setTimeout(quietDataTables, 3000); // jQuery／DataTables 載入完才有作用，晚一點再補一次
  const mrn = getParam('histno');
  const mrnHash = mrn ? await sha(mrn) : null;
  const alias = aliasFromTitle(document.title) || ('病歷-' + (mrnHash || 'unknown').slice(0, 6));
  setCurrent({ alias, mrnHash, ts: Date.now() });
  purgeStale();
  const ui = makePanel('查房小幫手');
  ui.status(`目前病人：${alias}`);
  const refresh = () => ui.list(checklist(alias));
  refresh();
  setInterval(refresh, 2500);
  // ---- 套餐：查房（完整／精簡）／接新病人／報新病人（同時決定收集項目、時間窗與 Claude 提示詞） ----
  const sel = addPresetSelect(ui);
  ui.button('收集', () => { GM_setValue('hwh:mode', sel.value); return startQueue(ui, alias); });

  addItemsPanel(ui, sel, refresh);

  ui.button('複製', async () => {
    const pack = packFor(alias, sel.value);
    const ok = await copyText(pack);
    ui.status(ok ? `已複製（${pack.length} 字）。請到 Claude 貼上。` : '複製失敗，請改用 Tampermonkey 選單「顯示資料包」');
  });
  ui.button('顯示', () => { showCardOverlay(alias); });

  addXferControls(ui, () => sendToPhone(ui, alias));
  ui.button('加入此頁', () => { const l = snapshotPage(alias); ui.status(`已加入：${l}`); });
  ui.button('清除資料', () => { clearAll(); ui.status('已清除所有暫存資料'); refresh(); });
  const bt = batchHere();
  if (bt && !loadQ()) { await batchRun(ui, alias, bt); return; }
  await runQueue(ui, alias);
  // 自動收集：停在護理紀錄頁、有「連結NIS」鈕、目前沒有在跑、30 分鐘內沒自動跑過（用上次選的套餐）
  if (!loadQ() && pickNisButton()) {
    const k = 'hwh:autoDone:' + alias;
    if (Date.now() - GM_getValue(k, 0) > 30 * 60 * 1000) {
      GM_setValue(k, Date.now());
      ui.status('自動收集中…');
      await startQueue(ui, alias);
    }
  }
}

/* ===================== rkeprd 子系統（醫囑／處置／處方／病程／NIS） ===================== */
function closeSoon(ui) {
  if (window.top !== window) return; // 只有「腳本自己開的」分頁才會走到這裡（captureRoute／NIS 自動流程），一律抓完自動關
  setTimeout(() => { try { window.close(); } catch (e) { /* 瀏覽器不允許就算了 */ } ui && ui.status && ui.status(ui.last + '\n（可手動關閉此分頁）'); }, 1200);
}

async function captureRoute(route) {
  // 只處理「腳本自己點開」的分頁（點之前留了記號，120 秒內有效，抓成功才清除；中途重新導向的頁面也算）。使用者自己開的分頁：不讀、不顯示面板、不關閉。
  if (Date.now() - GM_getValue('hwh:sub:' + route, 0) > 120000) return;
  const ui = window.top === window ? makePanel('查房小幫手') : null;
  GM_setValue('hwh:subStart:' + route, Date.now()); // 這個子頁真的開出來了（主頁用來分辨「還在載入」和「根本沒開」）
  const say = (t) => {
    finMark(route); // 成功、失敗、沒資料，都是「處理完了」
    if (ui) { ui.status(t); ui.last = t; }
    if (/^已擷取/.test(t)) GM_deleteValue('hwh:err:' + route); else GM_setValue('hwh:err:' + route, { t: Date.now(), msg: String(t).slice(0, 80) });
  };
  const cur = getCurrent();
  const alias0 = cur ? cur.alias : null;
  try {
    if (route === 'orders') {
      const ok = await waitFor(() => document.querySelector('#DcTable tr'), 12000);
      if (!ok) return say('醫囑頁沒有載入表格');
      await waitStable(() => { const t = document.querySelector('#DcTable'); return t ? t.rows.length + ':' + t.textContent.length : ''; });
      const f = document.forms.order_form;
      const t = await resolveTarget(f && f.s_orhistno ? f.s_orhistno.value : null);
      if (!t.ok) return say(t.reason);
      const data = parseOrders(document);
      if (!data) return say('解析醫囑失敗');
      saveModule(t.alias, 'orders', data);
      say(`已擷取醫囑（${data.exams.length} 筆檢查檢驗、${data.trt.length} 筆處置）→ ${t.alias}${t.verified ? '' : '（未能核對病人）'}`);
    } else if (route === 'treat') {
      const ok = await waitFor(() => document.querySelector('#createListTable tr'), 12000);
      if (!ok) return say('處置頁沒有載入表格');
      await waitStable(() => { const t = document.querySelector('#createListTable'); return t ? t.rows.length + ':' + t.textContent.length + ':' + document.body.textContent.length : ''; });
      const t = await resolveTarget(null);
      if (!t.ok) return say(t.reason);
      const data = parseTreatments(document);
      if (!data) return say('解析處置失敗');
      saveModule(t.alias, 'treat', data);
      say(`已擷取處置 ${data.items.length} 筆、診斷 ${data.diagnoses.length} 列、過敏 ${data.allergies.length} 列 → ${t.alias}（未能核對病人）`);
    } else if (route === 'meds') {
      const ok = await waitFor(() => document.querySelector('#usingDrugCSTPtable tr'), 12000);
      if (!ok) return say('處方頁沒有載入使用中藥品表');
      await waitStable(() => { const t = document.querySelector('#usingDrugCSTPtable'); return t ? t.rows.length + ':' + t.textContent.length : ''; }, 1000, 20000);
      const t = await resolveTarget(mrnFromTitleDigits());
      if (!t.ok) return say(t.reason);
      const items = parseActiveMeds(document) || [];
      saveModule(t.alias, 'meds', { items });
      say(`已擷取使用中藥品 ${items.length} 筆 → ${t.alias}${t.verified ? '' : '（未能核對病人）'}`);
    } else if (route === 'notes') {
      const ok = await waitFor(() => document.querySelector('table#list tr'), 12000);
      if (!ok) return say('病程頁沒有載入清單');
      await waitStable(() => { const t = document.querySelector('table#list'); return t ? t.rows.length + ':' + t.textContent.length : ''; });
      const t = await resolveTarget(getParam('histno'));
      if (!t.ok) return say(t.reason);
      const items = parseNoteList(document) || [];
      // 內文：頁面下方 #viewhistorydata 一次列出每一篇，不用逐篇點開；等它載入穩定後讀（新到舊，依勾選取最新一篇或全部）
      if (items.length) await waitFor(() => parseNoteBodies(document).length, 8000, 300); // 清單是空的就不可能有內文，不用等
      await waitStable(() => { const v = document.querySelector('#viewhistorydata'); return v ? String(v.textContent.length) : ''; }, 600, 4000, 200);
      let bodies = parseNoteBodies(document).sort((x, y) => (x.dt < y.dt ? 1 : -1));
      const nh = cfg().notesHours; // 0＝全部；否則只留這幾小時內的，一篇都沒有時附上最新一篇
      let fallback = false;
      if (nh > 0) {
        const since = Date.now() - nh * 3600000;
        const inWin = bodies.filter((b) => new Date(b.dt.replace(/\//g, '-').replace(' ', 'T') + ':00').getTime() >= since);
        fallback = !inWin.length && bodies.length > 0;
        bodies = inWin.length ? inWin : bodies.slice(0, 1);
      }
      const phiN = { name: '', mrn: getParam('histno') || '', birth: '' }; // 病程頁標題沒有姓名，用網址的病歷號遮蔽；內文裡的「姓名：」「病歷號」等欄位另有通用規則
      bodies = bodies.map((b) => ({ dt: b.dt, date: b.date, time: b.time, sec: Object.fromEntries(Object.entries(b.sec).map(([k, v]) => [k, scrubText(v, phiN).slice(0, 6000)])) }));
      saveModule(t.alias, 'notes', { items, bodies, hours: nh, fallback });
      say(`已擷取病程紀錄清單 ${items.length} 筆、內文 ${bodies.length} 篇 → ${t.alias}${t.verified ? '' : '（未能核對病人）'}`);
    }
  } catch (e) {
    say('錯誤：' + (e && e.message ? e.message : e));
    return;
  }
  void alias0;
  GM_deleteValue('hwh:sub:' + route);
  closeSoon(ui);
}

/* ---------- NIS 紀錄整合查詢（週表） ---------- */
function findByText(label) {
  return [...document.querySelectorAll('a,button,input,div,span,td,li')].find((e) => norm(e.value || e.textContent) === label && !e.querySelector('a,button,input'));
}
async function captureNisGrid() {
  const ui = window.top === window ? makePanel('查房小幫手 NIS') : null;
  const lines = [];
  GM_setValue('hwh:gridSeen', Date.now()); // 讓 NIS 外殼知道紀錄整合查詢視窗真的開出來了
  const note = (t) => {
    lines.push(t); if (lines.length > 6) lines.shift();
    if (ui) { ui.status(lines.join('\n')); ui.last = lines.join('\n'); }
    if (/^✘/.test(t)) GM_setValue('hwh:err:nis', { t: Date.now(), msg: String(t).slice(2, 82) });
    else if (/^✔/.test(t)) GM_deleteValue('hwh:err:nis');
  };
  // 只自動讀「腳本自己開的」紀錄整合視窗（openGrid／翻頁按鈕會留下 90 秒內有效的記號）；使用者自己開的只提供手動按鈕
  const mine = Date.now() - GM_getValue('hwh:gridOpen', 0) < 90000;
  const grab = async () => {
    const got = await waitFor(() => parseNisGrid(document), 12000);
    if (!got) { note('✘ 沒有找到紀錄整合的表格'); return null; }
    await waitStable(() => { const g = parseNisGrid(document); return g ? g.dates.join(',') + ':' + g.items.length : ''; }, 1200, 8000);
    const g2 = parseNisGrid(document) || got;
    const t = await resolveTarget(null);
    if (!t.ok) { note('✘ ' + t.reason); return null; }
    const prev = getData(t.alias).modules.nis || null;
    saveModule(t.alias, 'nis', mergeNis(prev && prev.days ? prev : null, g2));
    note(`✔ 紀錄整合 ${g2.dates[0].slice(5)}～${g2.dates[g2.dates.length - 1].slice(5)}，${g2.items.length} 個有資料的項目 → ${t.alias}`);
    return g2;
  };
  const back = async () => {
    const first = (parseNisGrid(document) || { dates: [''] }).dates[0];
    const el = findByText('前一頁');
    if (!el) { note('找不到「前一頁」按鈕，只抓到這一週'); return; }
    GM_setValue('hwh:gridOpen', Date.now()); // 翻頁後頁面可能整頁重新載入，新頁面要知道這是腳本在操作
    safeClick(el, '前一頁');
    const moved = await waitFor(() => { const g = parseNisGrid(document); return g && g.dates[0] !== first ? g : null; }, 6000, 300);
    if (!moved) { note('翻到前一週沒有反應'); return; }
    await grab();
  };
  const g1 = mine ? await grab() : null;
  if (mine && !g1) finMark('nis'); // 抓失敗：也是「處理完了」，主頁不必等
  // 第一頁是從今天往後的一週，過去幾天的 I/O 在前一頁：自動往前翻一頁（頁面若整頁重新載入，新頁面會再抓一次並合併）
  const justPaged = Date.now() - GM_getValue('hwh:nisBackDone', 0) < 30000; // 30 秒內剛翻過頁＝這是翻頁後重新載入的頁面
  if (g1 && cfg().nisBackPages > 0 && !justPaged) {
    GM_setValue('hwh:nisBackDone', Date.now());
    await back();
  }
  if (mine) finMark('nis');
  if (!ui) return;
  if (!mine) {
    note('這是你自己開的視窗，不會自動讀取；要抓請按「抓這一頁」。');
    ui.button('抓這一頁', async () => { GM_setValue('hwh:gridOpen', Date.now()); await grab(); });
  }
  // 自動收集帶起來的紀錄整合視窗：抓到資料就自己關掉（手動開的不關，才能用下面的按鈕）
  if (g1 && Date.now() - GM_getValue('hwh:autoRunAt', 0) < 180000) { note('✔ 抓完，這個視窗即將自動關閉。'); closeSoon(ui); return; }
  for (const lb of ['前一頁', '下一頁', '顯示七天']) {
    ui.button(lb + ' 並重抓', async () => {
      const el = findByText(lb);
      if (!el) throw new Error('找不到「' + lb + '」按鈕');
      GM_setValue('hwh:gridOpen', Date.now());
      safeClick(el, lb);
      await sleep(1800);
      await grab();
    });
  }
}

/* ---------- NIS 外殼：護理紀錄 PDF ---------- */
const nisState = { pdf: null };
async function nisShellPage() {
  if (window.top !== window) return;
  const ui = makePanel('查房小幫手 NIS');
  const lines = [];
  const note = (t) => { lines.push(t); if (lines.length > 6) lines.shift(); ui.status(lines.join('\n')); };
  note('NIS：可抓護理紀錄（' + (cfg().hours > 0 ? '過去 ' + cfg().hours + ' 小時' : '本次住院全部') + '）或開紀錄整合查詢。');
  const grabNursing = async () => {
    const cur = getCurrent();
    if (!cur) throw new Error('尚無目前病人：請回到電子病歷病人頁按 F5 重新整理一次（剛換過腳本版本時需要）');
    note('讀取護理紀錄 PDF…');
    const fr = document.querySelector('#rightframe');
    const isPdf = () => { try { return /ProgressNote\/pdf\.do/.test(fr.contentWindow.location.pathname); } catch (e) { return false; } };
    if (!isPdf()) {
      const b = document.querySelector('#mm10');
      if (!b) throw new Error('找不到「護理紀錄PDF」按鈕');
      safeClick(b, '護理紀錄PDF');
      await waitFor(isPdf, 12000);
    }
    if (!isPdf()) throw new Error('護理紀錄 PDF 沒有載入');
    const resp = await fetch(fr.contentWindow.location.href, { credentials: 'include' });
    const buf = await resp.arrayBuffer();
    nisState.pdf = buf.slice(0);
    if (typeof pdfjsLib === 'undefined') throw new Error('pdf.js 沒有載入，只能用「下載 PDF」');
    // 瀏覽器端不用另開 worker 檔：pdf.worker.min.js 已用 @require 載入（globalThis.pdfjsWorker），pdf.js 會在主執行緒執行
    if (!pdfjsLib.GlobalWorkerOptions.workerSrc) pdfjsLib.GlobalWorkerOptions.workerSrc = 'about:blank';
    const doc = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
    const pages = [];
    for (let p = 1; p <= doc.numPages; p++) {
      const tc = await (await doc.getPage(p)).getTextContent();
      pages.push(tc.items.map((i) => ({ x: i.transform[4], y: i.transform[5], str: i.str, w: i.width })));
    }
    const { records, phi } = parseNursingPages(pages);
    if (phi.mrn && cur.mrnHash && (await sha(phi.mrn)) !== cur.mrnHash) throw new Error('這份 PDF 的病人與目前病人不同，已略過');
    const c = cfg();
    const ad = c.hours > 0 ? null : admitDate(cur.alias);
    const out = filterNursing(records, { hours: c.hours, bloodMode: c.bloodMode, phi, since: ad });
    saveModule(cur.alias, 'nursing', { hours: c.hours, records: out });
    note(`✔ 已擷取護理紀錄：全部 ${records.length} 筆，${c.hours > 0 ? '過去 ' + c.hours + ' 小時' : '本次住院全部'} ${out.length} 筆 → ${cur.alias}`);
    nisState.nursingOk = true;
  };
  const grabNurseAdm = async () => { // 「入院評估PDF」（#mm15）：護理師在入院時填的評估；版面不固定，整頁文字還原成行，去掉個資行後放進資料包
    const cur = getCurrent();
    if (!cur) throw new Error('尚無目前病人：請回到電子病歷病人頁按 F5 重新整理一次');
    note('讀取護理入院評估 PDF…');
    const fr = document.querySelector('#rightframe');
    const isPdf = () => { try { return /\/NIS\/report\/Enter\/pdf\.do/.test(fr.contentWindow.location.pathname); } catch (e) { return false; } };
    if (!isPdf()) {
      const b = document.querySelector('#mm15');
      if (!b) throw new Error('找不到「入院評估PDF」按鈕');
      safeClick(b, '入院評估PDF');
      await waitFor(isPdf, 12000);
    }
    if (!isPdf()) throw new Error('入院評估 PDF 沒有載入（這位病人可能沒有入院評估）');
    const resp = await fetch(fr.contentWindow.location.href, { credentials: 'include' });
    const buf = await resp.arrayBuffer();
    if (typeof pdfjsLib === 'undefined') throw new Error('pdf.js 沒有載入');
    if (!pdfjsLib.GlobalWorkerOptions.workerSrc) pdfjsLib.GlobalWorkerOptions.workerSrc = 'about:blank';
    const doc = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
    const pages = [];
    for (let p = 1; p <= doc.numPages; p++) {
      const tc = await (await doc.getPage(p)).getTextContent();
      pages.push(tc.items.map((i) => ({ x: i.transform[4], y: i.transform[5], str: i.str, w: i.width })));
    }
    const r = parseNurseAdmPages(pages);
    if (r.phi.mrn && cur.mrnHash && (await sha(r.phi.mrn)) !== cur.mrnHash) throw new Error('這份 PDF 的病人與目前病人不同，已略過');
    const text = r.sel.join('\n').slice(0, 8000);
    saveModule(cur.alias, 'nurseAdm', { text, rows: r.picked ? r.rows : [], pages: r.pages, lines: r.sel.length });
    note(`✔ 已擷取護理入院評估（${r.picked ? "只留指定欄位" : "版面不符，改存全文"}）：${r.pages} 頁、${r.sel.length} 行 → ${cur.alias}` + (text ? "" : "（內容是空的）"));
    nisState.admOk = true;
  };
  const openGrid = () => {
    const b = document.querySelector('#mm14');
    if (!b) throw new Error('找不到「紀錄整合查詢」按鈕');
    GM_setValue('hwh:gridOpen', Date.now());
    safeClick(b, '紀錄整合查詢');
    note('已開啟紀錄整合查詢，內容會自動擷取。');
  };
  ui.button('抓入院評估', async () => { try { await grabNurseAdm(); } catch (e) { note('✘ ' + (e && e.message ? e.message : e)); } });
  ui.button('抓護理紀錄', async () => { try { await grabNursing(); } catch (e) { note('✘ ' + (e && e.message ? e.message : e)); } });
  ui.button('下載 PDF', () => {
    if (!nisState.pdf) throw new Error('請先按「抓護理紀錄」');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([nisState.pdf], { type: 'application/pdf' }));
    a.download = 'nursing-progress-note.pdf';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  });
  // 點下去之後確認視窗真的開出來（紀錄整合查詢頁一載入會留下記號）；沒開出來就再點一次，還是沒有就顯示原因
  const openGridVerified = async () => {
    const t0 = Date.now();
    const seen = () => (GM_getValue('hwh:gridSeen', 0) > t0 ? 1 : 0);
    openGrid();
    let ok = await waitFor(seen, 12000, 500);
    if (!ok) { note('紀錄整合查詢沒有開出來，再點一次…'); openGrid(); ok = await waitFor(seen, 12000, 500); }
    if (!ok) {
      const msg = '紀錄整合查詢視窗沒有開出來（彈出視窗可能被擋，或按鈕沒有反應）';
      note('✘ ' + msg);
      GM_setValue('hwh:err:nis', { t: Date.now(), msg });
    }
    return !!ok;
  };
  ui.button('開紀錄整合查詢', openGridVerified);
  // 由病人頁的「收集」帶起來時自動執行（60 秒內有效，只跑一次）
  const flag = GM_getValue('hwh:autoNis', 0);
  if (flag && Date.now() - flag < 60000) {
    GM_deleteValue('hwh:autoNis');
    GM_setValue('hwh:autoRunAt', Date.now()); // 讓紀錄整合視窗知道這是自動收集帶起來的，抓完可以自己關掉
    if (runOn('nurseAdm')) { try { await grabNurseAdm(); } catch (e) { note('✘ 自動抓護理入院評估失敗：' + (e && e.message ? e.message : e)); } finally { finMark('nurseAdm'); } }
    if (runOn('nursing')) { try { await grabNursing(); } catch (e) { note('✘ 自動抓護理紀錄失敗：' + (e && e.message ? e.message : e)); } finally { finMark('nursing'); } }
    let gridOk = !runOn('nis'); // 這個套餐沒勾 I/O 就不開紀錄整合查詢
    if (runOn('nis')) { try { gridOk = await openGridVerified(); } catch (e) { note('✘ 紀錄整合：' + (e && e.message ? e.message : e)); } if (!gridOk) finMark('nis'); }
    if (gridOk && (nisState.nursingOk || !runOn('nursing')) && (nisState.admOk || !runOn('nurseAdm'))) { note('✔ 抓完，這個視窗即將自動關閉。'); closeSoon(ui); }
    if (!gridOk) {
      note('→ 在這個視窗任意處點一下，我會在那一下裡重開紀錄整合查詢（瀏覽器只允許真人點擊開視窗）。');
      armOnClick(() => { openGridVerified().catch((e) => note('✘ 紀錄整合：' + (e && e.message ? e.message : e))); });
    }
  }
}

/* ---------- Tampermonkey 選單 ---------- */
function registerMenus() {
  GM_registerMenuCommand('護理紀錄「血品」規則…', () => {
    const v = prompt('血品規則：before＝刪掉「血品」之前的文字（預設）\nthrough＝連「血品」一起刪\nafter＝只留到「血品」\ndrop＝整筆不要\noff＝不處理', cfg().bloodMode);
    if (v) GM_setValue('hwh:cfg', Object.assign({}, GM_getValue('hwh:cfg', {}), { bloodMode: v.trim() }));
  });
  GM_registerMenuCommand('傳到手機（Google Sheet）設定…', () => { const cur = getCurrent(); showCloudOverlay(cur ? cur.alias : ''); });
  GM_registerMenuCommand('清除所有暫存資料', () => { clearAll(); });
  GM_registerMenuCommand('顯示目前資料包', () => {
    const cur = getCurrent();
    if (!cur) { alert('尚無目前病人'); return; }
    const text = buildPack(cur.alias, getData(cur.alias).modules, { mode: 'A', days: 3, reportDays: cfg().reportDays });
    const w = window.open('', '_blank');
    if (w) { w.document.title = '資料包'; const pre = w.document.createElement('pre'); pre.style.whiteSpace = 'pre-wrap'; pre.textContent = text; w.document.body.appendChild(pre); }
  });
}

/* ---------- 進入點 ---------- */
(async function main() {
  try {
    if (window.top === window) registerMenus();
    const host = location.hostname;
    const p = location.pathname;
    if ((host === 'web9.vghtpe.gov.tw' || host === 'rkeprd.vghtpe.gov.tw') && p.startsWith('/emr/qemr/')) return /[?&]action=findPatient/.test(location.search) ? await listPage() : await emrPage();
    if (host === 'rkeprd.vghtpe.gov.tw' && notePageKind(location)) { // Progress／Admission 草稿帶入頁（唯一會寫進頁面的功能；只填文字欄位）
      let keysP = null;
      const keys = () => keysP || (keysP = cloudKeys(cloudCfg().p));
      draftPageInit({
        doc: document, loc: location, now: () => Date.now(), ready: cloudReady,
        pull: async () => { const c = cloudCfg(); return cloudPull(c, await keys(), gmSend(c), 0); },
        push: async (memo, prevN) => { const c = cloudCfg(); return cloudPutMemo(c, await keys(), memo, CLOUD_KEEP_H, gmSend(c), prevN); },
      });
      return;
    }
    if (host === 'rkeprd.vghtpe.gov.tw') {
      if (p.startsWith('/IPDORD/')) return await captureRoute('orders');
      if (p.startsWith('/VGHTRTE/')) return await captureRoute('treat');
      if (p.startsWith('/CTP/')) return await captureRoute('meds');
      if (p.startsWith('/prg/')) return await captureRoute('notes');
      if (p.startsWith('/NIS/report/RIR/')) return await captureNisGrid();
      if (p === '/NIS/reportForEmr.do') return await nisShellPage();
    }
  } catch (e) {
    console.error('[查房小幫手]', e);
  }
})();

})();
