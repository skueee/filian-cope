import {
	Body,
	Container,
	Head,
	Html,
	Preview,
	Text,
} from "@react-email/components";
import { render } from "@react-email/render";
import { randomFromArray, salutations } from "../lib/random";

const fontStack =
	"-apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

export default function UnsubscriptionConfirmationEmail() {
	return (
		<Html>
			<Head />
			<Preview>Goodbye!</Preview>
			<Body
				style={{
					backgroundColor: "#f5f5f5",
					fontFamily: fontStack,
					margin: 0,
					padding: 0,
				}}
			>
				<Container>
					<Text style={{ fontSize: 15 }}>
						{randomFromArray(salutations)},
						<br />
						You are now unsubscribed from this, and this is normally the last
						email I'll send to you (well, technically, it's my Worker that sends
						it for me).
						<br />
						If you every have an enquiry, a question, or if you still receive
						emails, just contact me back! I'll make sure to solve your problems.
						<br />
						<br />
						Goodbye,
						<br />
						skue
					</Text>
				</Container>
			</Body>
		</Html>
	);
}

export async function renderUnsubscriptionConfirmationEmail() {
	const component = <UnsubscriptionConfirmationEmail />;
	return {
		html: await render(component),
		text: await render(component, { plainText: true }),
	};
}
