import type { usptoCase } from "../index";
import {
	Body,
	Button,
	Container,
	Head,
	Heading,
	Html,
	Preview,
	Section,
	Text,
} from "@react-email/components";
import { render } from "@react-email/render";
import { Fragment } from "react";
import { randomFromArray, salutations } from "../lib/random";

const fontStack =
	"-apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

const mockData: usptoCase = {
	statuses: [
		{
			entryNumber: 39,
			entryCode: "F.113",
			entryType: "Filing",
			proceedingNum: 0,
			entryDate: "2026-11-21",
			entryDesc: "OH SHE'S HERE",
		},
		{
			entryNumber: 38,
			entryCode: "G.NA",
			entryType: "Filing",
			proceedingNum: 0,
			entryDate: "2026-10-02",
			entryDesc: "FILIAN IS LOST",
		},
	],
};

UsptoUpdateEmail.PreviewProps = { data: mockData };

export default function UsptoUpdateEmail({ data }: { data: usptoCase }) {
	return (
		<Html>
			<Head />
			<Preview>Time to cope: FILIAN trademark got updated!</Preview>
			<Body
				style={{
					backgroundColor: "#f5f5f5",
					fontFamily: fontStack,
					margin: 0,
					padding: 0,
				}}
			>
				<Container style={{ padding: "24px 16px" }}>
					<Text style={{ fontSize: 15, lineHeight: "22px" }}>
						{randomFromArray(salutations)},
						<br />
						This was just to inform you that the FILIAN trademark got updated :)
					</Text>

					<Section
						style={{
							backgroundColor: "#000000",
							padding: 24,
							textAlign: "center",
						}}
					>
						<Heading as="h3" style={{ color: "#ffffff", margin: "0 0 16px" }}>
							Old status:
						</Heading>
						<Fragment key={data.statuses[1].entryNumber}>
							<Section
								style={{
									backgroundColor: "#ffffff",
									color: "#000000",
									padding: "10px 16px",
									textAlign: "center",
								}}
							>
								<Text style={{ margin: 0, fontSize: 14 }}>
									{data.statuses[1].entryDate} — {data.statuses[1].entryCode}:{" "}
									{data.statuses[1].entryDesc}
								</Text>
							</Section>
							<Section style={{ height: 8, lineHeight: "8px", fontSize: 8 }}>
								&nbsp;
							</Section>
						</Fragment>
					</Section>

					<Section
						style={{
							backgroundColor: "#000000",
							padding: 24,
							textAlign: "center",
						}}
					>
						<Heading as="h3" style={{ color: "#ffffff", margin: "0 0 16px" }}>
							New status:
						</Heading>
						<Fragment key={data.statuses[0].entryNumber}>
							<Section
								style={{
									backgroundColor: "#ffffff",
									color: "#000000",
									padding: "10px 16px",
									textAlign: "center",
								}}
							>
								<Text style={{ margin: 0, fontSize: 14 }}>
									{data.statuses[0].entryDate} — {data.statuses[0].entryCode}:{" "}
									{data.statuses[0].entryDesc}
								</Text>
							</Section>
							<Section style={{ height: 8, lineHeight: "8px", fontSize: 8 }}>
								&nbsp;
							</Section>
						</Fragment>
					</Section>

					<Section style={{ height: 16, lineHeight: "24px", fontSize: 16 }}>
						&nbsp;
					</Section>

					<Section style={{ textAlign: "center" }}>
						<Button
							style={{
								padding: "10px 15px",
								backgroundColor: "#000000",
								color: "#ffff",
								fontSize: 21,
							}}
							href="https://tmsearch.uspto.gov/search/search-results/99557803"
						>
							See all the infos!
						</Button>
					</Section>

					<Text
						style={{ fontSize: 15, lineHeight: "22px", textAlign: "center" }}
					>
						{randomFromArray([
							"Have a great day!",
							"Bye!",
							"Have a nice day!",
							"In hope that your day is filled with hapiness.",
						])}
						<br />
						If you ever need to unsubscribe, just send me an email! I'll look at
						it in the shortest delays.
					</Text>
				</Container>
			</Body>
		</Html>
	);
}

export async function renderUsptoUpdateEmail(data: usptoCase) {
	const component = <UsptoUpdateEmail data={data} />;
	return {
		html: await render(component),
		text: await render(component, { plainText: true }),
	};
}
