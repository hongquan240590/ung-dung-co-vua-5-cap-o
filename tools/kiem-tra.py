"""Kiểm tra chéo kho câu đố bằng thư viện python-chess (pip install chess): python3 tools/kiem-tra.py"""
import json, re, os, chess
here = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(here, '../puzzles.js')).read()
data = json.loads(re.sub(r'^(\w+): \[', r'"\1": [', src[src.index('{'):src.rindex('}') + 1], flags=re.M))
V = [0, 1, 3, 3, 5, 9, 100]; bad = 0
def mates(b):
    r = []
    for m in b.legal_moves:
        b.push(m); r += [m] if b.is_checkmate() else []; b.pop()
    return r
def forced(b, m):
    b.push(m); rep = list(b.legal_moves); ok = bool(rep)
    for k in rep:
        b.push(k); ok = ok and bool(mates(b)); b.pop()
        if not ok: break
    b.pop(); return ok
def check(t, p):
    b = chess.Board(p['fen'] + ' 0 1'); assert b.is_valid(), 'thế cờ sai'
    ok = [chess.Move.from_uci(u) for u in p['ok']]; assert ok and all(m in b.legal_moves for m in ok), 'nước sai luật'
    if t == 'mate1': assert set(mates(b)) == set(ok)
    elif t == 'mate2':
        assert not mates(b); assert [m for m in b.legal_moves if forced(b, m)] == ok
        b.push(ok[0]); b.push_uci(p['line'][0]); assert mates(b)
    elif t in ('free', 'trade'):
        for m in ok:
            v, a = V[b.piece_type_at(m.to_square)], V[b.piece_type_at(m.from_square)]; b.push(m)
            re_ = any(k.to_square == m.to_square for k in b.legal_moves); b.pop()
            assert v >= 3 and (not re_ if t == 'free' else re_ and a < v)
    elif t == 'save': assert b.is_attacked_by(chess.BLACK, chess.parse_square(p['aim'][0])) and b.color_at(chess.parse_square(p['aim'][0]))
    elif t == 'fork':
        m = ok[0]; b.push(m); aim = [chess.parse_square(a) for a in p['aim']]
        assert len(aim) >= 2 and all(a in b.attacks(m.to_square) and b.color_at(a) is chess.BLACK for a in aim), 'không phải bắt đôi'
        b.push_uci(p['line'][0]); k = chess.Move.from_uci(p['line'][1]); assert k.from_square == m.to_square and b.is_capture(k); b.push(k)
for t, L in data.items():
    for p in L:
        try: check(t, p)
        except (AssertionError, ValueError) as e: bad += 1; print('SAI', t, p, e)
    print(t, len(L), 'câu; khác nhau', len({p['fen'] for p in L}))
raise SystemExit(bool(bad))
