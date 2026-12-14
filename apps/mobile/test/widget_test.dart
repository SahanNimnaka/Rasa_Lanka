import 'package:flutter_test/flutter_test.dart';
import 'package:rasa_lanka/main.dart';

void main() {
  testWidgets('app builds', (tester) async {
    await tester.pumpWidget(const RasaLankaApp());
    await tester.pump();
    expect(find.text('Splash'), findsOneWidget);
  });
}
