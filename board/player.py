from board.game_square import GameSquare

class Player:

    def __init__(self, name, field, tokens, games_list=None, review_list=None):
        self.name = name
        self.field = field
        self.tokens = tokens
        self.games_list = games_list or []
        self.review_list = review_list or []

    def save(self):
        return {
            "name": self.name,
            "tokens": self.tokens,
            "field": [
                [square.save() if hasattr(square, 'save') else square for square in row]
                for row in self.field
            ]
        }

    @staticmethod
    def load_from_data(data: dict) -> 'Player':
        player = Player(data['name'], [], data['tokens'])
        for row_data in data['field']:
            row = []
            for sq in row_data:
                square = GameSquare(
                    sq['column'], sq['row'],
                    sq['name'], sq['description'],
                    difficulty=sq.get('difficulty', 'hard'),
                )
                square.status = sq['status']
                square.mark = sq['mark']
                square.current_game = sq.get('current_game')
                square.close_reason = sq.get('close_reason')
                row.append(square)
            player.field.append(row)
        return player